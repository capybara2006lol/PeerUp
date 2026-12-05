package com.peerup.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-schedule-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=admin@schedule.test",
    "app.superadmin.password=local-test-password-123"
})
class MentorScheduleFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Value("${local.server.port}") private int port;
    @Autowired private JdbcTemplate jdbc;

    @Test
    void slotsWaitlistAndCancellationFollowFirstComeFirstServed() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String mentor = register("mentor-" + suffix, "Ментор", true);
        String mentorId = field(mentor, "id");
        String mentorToken = field(mentor, "token");
        String studentOne = field(register("student1-" + suffix, "Первый", false), "token");
        String studentTwo = field(register("student2-" + suffix, "Второй", false), "token");
        String studentThree = field(register("student3-" + suffix, "Третий", false), "token");
        String superToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@schedule.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        assertThat(call("PATCH", "/admin/users/" + mentorId + "/role", "{\"role\":\"MENTOR\"}",
            superToken).statusCode()).isEqualTo(200);

        Instant start = Instant.now().plus(2, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MINUTES);
        String openBody = "{\"startsAt\":\"" + start + "\",\"durationMinutes\":30}";
        assertThat(call("POST", "/mentor/slots", openBody, studentOne).statusCode()).isEqualTo(403);
        String slot = call("POST", "/mentor/slots", openBody, mentorToken).body();
        String slotId = field(slot, "id");
        assertThat(slot).contains("\"status\":\"OPEN\"", "\"durationMinutes\":30");
        assertThat(call("GET", "/mentors/" + mentorId + "/slots", null, null).body()).contains(slotId);
        assertThat(call("POST", "/mentor/slots", openBody, mentorToken).statusCode()).isEqualTo(409);

        String bookingBody = "{\"slotId\":\"" + slotId + "\",\"sectionNumber\":\"2.4\"}";
        String firstBooking = call("POST", "/slot-bookings", bookingBody, studentOne).body();
        String firstBookingId = field(firstBooking, "id");
        assertThat(firstBooking).contains("\"status\":\"CONFIRMED\"");
        assertThat(call("POST", "/slot-bookings", bookingBody, studentTwo).statusCode()).isEqualTo(409);
        assertThat(call("POST", "/slot-bookings", bookingBody, mentorToken).statusCode()).isEqualTo(403);

        String waitBody = "{\"mentorId\":\"" + mentorId + "\",\"startsAt\":\"" + start +
            "\",\"durationMinutes\":30,\"sectionNumber\":\"2.4\"}";
        String secondWait = call("POST", "/slot-waitlist", waitBody, studentTwo).body();
        String secondWaitId = field(secondWait, "id");
        String thirdWait = call("POST", "/slot-waitlist", waitBody, studentThree).body();
        assertThat(secondWait).contains("\"position\":1");
        assertThat(thirdWait).contains("\"position\":2");
        assertThat(call("POST", "/slot-waitlist", waitBody, studentTwo).statusCode()).isEqualTo(409);
        assertThat(call("POST", "/slot-bookings/" + firstBookingId + "/cancel", null, studentTwo).statusCode()).isEqualTo(404);

        assertThat(call("POST", "/slot-bookings/" + firstBookingId + "/cancel", null, studentOne).statusCode()).isEqualTo(200);
        String secondBookings = call("GET", "/slot-bookings", null, studentTwo).body();
        String secondBookingId = field(secondBookings, "id");
        assertThat(secondBookings).contains("\"status\":\"CONFIRMED\"", slotId);
        assertThat(call("GET", "/slot-waitlist", null, studentThree).body()).contains("\"position\":1");
        assertThat(call("GET", "/slot-waitlist", null, studentTwo).body()).contains(secondWaitId, "\"status\":\"ASSIGNED\"");
        assertThat(call("GET", "/notifications", null, studentTwo).body()).contains("WAITLIST_ASSIGNED");
        assertThat(call("POST", "/slot-bookings/" + secondBookingId + "/cancel", null, studentTwo).statusCode()).isEqualTo(200);
        String thirdBookings = call("GET", "/slot-bookings", null, studentThree).body();
        String thirdBookingId = field(thirdBookings, "id");
        assertThat(thirdBookings).contains("\"status\":\"CONFIRMED\"", slotId);

        assertThat(call("PATCH", "/mentor/slot-bookings/" + thirdBookingId + "/zoom-link",
            "{\"url\":\"https://us02web.zoom.us/j/123456\"}", studentOne).statusCode()).isEqualTo(403);
        assertThat(call("PATCH", "/mentor/slot-bookings/" + thirdBookingId + "/zoom-link",
            "{\"url\":\"javascript:alert(1)\"}", mentorToken).statusCode()).isEqualTo(400);
        assertThat(call("PATCH", "/mentor/slot-bookings/" + thirdBookingId + "/zoom-link",
            "{\"url\":\"https://us02web.zoom.us/j/123456\"}", mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/slot-bookings", null, studentThree).body()).contains("https://us02web.zoom.us/j/123456");
        assertThat(call("POST", "/mentor/slot-bookings/" + thirdBookingId + "/complete", null, mentorToken).statusCode()).isEqualTo(409);
        jdbc.update("UPDATE mentor_slots SET starts_at = ?, ends_at = ? WHERE id = ?",
            Timestamp.from(Instant.now().minus(90, ChronoUnit.MINUTES)),
            Timestamp.from(Instant.now().minus(60, ChronoUnit.MINUTES)), slotId);
        assertThat(call("POST", "/mentor/slot-bookings/" + thirdBookingId + "/complete", null, mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/mentors/" + mentorId, null, studentThree).body()).contains("\"canReview\":true");
    }

    @Test
    void matchingWaitlistIsBookedWhenMentorOpensSlotAndExtensionChecksOverlap() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String mentor = register("mentor-next-" + suffix, "Ментор", true);
        String mentorId = field(mentor, "id");
        String mentorToken = field(mentor, "token");
        String studentToken = field(register("student-next-" + suffix, "Студент", false), "token");
        String superToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@schedule.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        call("PATCH", "/admin/users/" + mentorId + "/role", "{\"role\":\"MENTOR\"}", superToken);
        Instant start = Instant.now().plus(3, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MINUTES);
        String waitBody = "{\"mentorId\":\"" + mentorId + "\",\"startsAt\":\"" + start +
            "\",\"durationMinutes\":45,\"sectionNumber\":\"2.4\"}";
        assertThat(call("POST", "/slot-waitlist", waitBody, studentToken).body()).contains("\"position\":1");
        String openBody = "{\"startsAt\":\"" + start + "\",\"durationMinutes\":45}";
        assertThat(call("POST", "/mentor/slots", openBody, mentorToken).body()).contains("\"status\":\"BOOKED\"");
        assertThat(call("GET", "/slot-bookings", null, studentToken).body()).contains("\"status\":\"CONFIRMED\"");

        Instant next = start.plus(2, ChronoUnit.HOURS);
        String first = call("POST", "/mentor/slots", "{\"startsAt\":\"" + next +
            "\",\"durationMinutes\":30}", mentorToken).body();
        String firstId = field(first, "id");
        Instant immediatelyAfter = next.plus(30, ChronoUnit.MINUTES);
        String following = call("POST", "/mentor/slots", "{\"startsAt\":\"" + immediatelyAfter +
            "\",\"durationMinutes\":30}", mentorToken).body();
        String followingId = field(following, "id");
        assertThat(call("PATCH", "/mentor/slots/" + firstId + "/duration",
            "{\"durationMinutes\":45}", mentorToken).statusCode()).isEqualTo(409);
        assertThat(call("DELETE", "/mentor/slots/" + followingId, null, mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("PATCH", "/mentor/slots/" + firstId + "/duration",
            "{\"durationMinutes\":45}", mentorToken).body()).contains("\"durationMinutes\":45");

        Instant otherTime = next.plus(2, ChronoUnit.HOURS);
        String otherMentor = register("mentor-other-" + suffix, "Другой ментор", true);
        String otherMentorId = field(otherMentor, "id");
        String otherMentorToken = field(otherMentor, "token");
        call("PATCH", "/admin/users/" + otherMentorId + "/role", "{\"role\":\"MENTOR\"}", superToken);
        String current = call("POST", "/mentor/slots", "{\"startsAt\":\"" + otherTime +
            "\",\"durationMinutes\":30}", mentorToken).body();
        String currentId = field(current, "id");
        String currentBooking = call("POST", "/slot-bookings", "{\"slotId\":\"" + currentId +
            "\",\"sectionNumber\":\"2.4\"}", studentToken).body();
        assertThat(currentBooking).contains("\"status\":\"CONFIRMED\"");
        String other = call("POST", "/mentor/slots", "{\"startsAt\":\"" +
            otherTime.plus(30, ChronoUnit.MINUTES) + "\",\"durationMinutes\":30}", otherMentorToken).body();
        assertThat(call("POST", "/slot-bookings", "{\"slotId\":\"" + field(other, "id") +
            "\",\"sectionNumber\":\"2.4\"}", studentToken).statusCode()).isEqualTo(200);
        assertThat(call("PATCH", "/mentor/slots/" + currentId + "/duration",
            "{\"durationMinutes\":45}", mentorToken).statusCode()).isEqualTo(409);

        Instant legacyTime = next.plus(3, ChronoUnit.HOURS);
        String oldRequest = call("POST", "/lesson-requests", "{\"mentorId\":\"" + mentorId +
            "\",\"sectionNumber\":\"2.4\",\"preferredAt\":\"" + legacyTime + "\"}",
            studentToken).body();
        assertThat(call("POST", "/mentor/lesson-requests/" + field(oldRequest, "id") + "/accept",
            null, mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("POST", "/mentor/slots", "{\"startsAt\":\"" + legacyTime +
            "\",\"durationMinutes\":30}", mentorToken).statusCode()).isEqualTo(409);

        Instant pendingTime = legacyTime.plus(90, ChronoUnit.MINUTES);
        String pending = call("POST", "/lesson-requests", "{\"mentorId\":\"" + mentorId +
            "\",\"sectionNumber\":\"2.4\",\"preferredAt\":\"" + pendingTime + "\"}",
            studentToken).body();
        assertThat(call("POST", "/mentor/slots", "{\"startsAt\":\"" + pendingTime +
            "\",\"durationMinutes\":30}", mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("POST", "/mentor/lesson-requests/" + field(pending, "id") + "/accept",
            null, mentorToken).statusCode()).isEqualTo(409);
    }

    private String register(String emailPrefix, String name, boolean mentor) throws Exception {
        return call("POST", "/auth/register", "{\"email\":\"" + emailPrefix + "@peerup.test\"," +
            "\"displayName\":\"" + name + "\",\"password\":\"test-password-123\"" +
            (mentor ? ",\"selectedRole\":\"MENTOR\"" : "") + "}", null).body();
    }

    private HttpResponse<String> call(String method, String path, String body, String token) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1" + path))
            .header("Content-Type", "application/json")
            .header("Origin", "http://127.0.0.1:4173");
        if (token != null) builder.header("Authorization", "Bearer " + token);
        builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        return HTTP.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String field(String json, String name) {
        var matcher = Pattern.compile("\\\"" + name + "\\\"\\s*:\\s*\\\"([^\\\"]+)\\\"").matcher(json);
        assertThat(matcher.find()).as("field %s in %s", name, json).isTrue();
        return matcher.group(1);
    }
}
