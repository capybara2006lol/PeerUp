package com.peerup.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-mentor-flow-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=admin@mentor-flow.test",
    "app.superadmin.password=local-test-password-123"
})
class MentorFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int port;

    @Test
    void answerAwardsPointsOnceAndLessonRequestNeedsMentorDecision() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String student = call("POST", "/auth/register", "{\"email\":\"student-" + suffix +
            "@peerup.test\",\"displayName\":\"Студент\",\"password\":\"student-password-123\"}", null).body();
        String mentor = call("POST", "/auth/register", "{\"email\":\"mentor-" + suffix +
            "@peerup.test\",\"displayName\":\"Ментор\",\"password\":\"mentor-password-123\",\"selectedRole\":\"MENTOR\"}", null).body();
        String studentToken = field(student, "token");
        String mentorToken = field(mentor, "token");
        String mentorId = field(mentor, "id");
        String superToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@mentor-flow.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        assertThat(call("GET", "/notifications", null, superToken).body())
            .contains("MENTOR_APPLICATION", "/admin/mentors");

        assertThat(call("GET", "/mentor/score", null, mentorToken).statusCode()).isEqualTo(403);
        String ownQuestion = call("POST", "/questions",
            "{\"section\":\"2.4\",\"text\":\"Как вычислить медиану в этом наборе?\"}", mentorToken).body();
        String ownQuestionId = field(ownQuestion, "id");
        assertThat(call("PATCH", "/admin/users/" + mentorId + "/role", "{\"role\":\"MENTOR\"}", superToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/notifications", null, mentorToken).body()).contains("MENTOR_APPROVED");
        String question = call("POST", "/questions",
            "{\"section\":\"2.4\",\"text\":\"Почему медиана отличается от среднего?\"}", studentToken).body();
        String questionId = field(question, "id");
        String answer = "{\"answer\":\"Медиана — центральное наблюдение, а среднее учитывает все значения, включая выбросы.\"}";
        assertThat(call("GET", "/mentor/questions", null, mentorToken).body()).contains(questionId).doesNotContain(ownQuestionId);
        assertThat(call("POST", "/mentor/questions/" + ownQuestionId + "/answer", answer, mentorToken).statusCode()).isEqualTo(409);
        assertThat(call("POST", "/mentor/questions/" + questionId + "/answer", answer, mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/notifications", null, studentToken).body())
            .contains("QUESTION_ANSWERED", "/question/" + questionId);
        assertThat(call("GET", "/mentor/score", null, mentorToken).body()).contains("\"points\":10", "\"answersCount\":1");
        assertThat(call("GET", "/mentors/leaderboard", null, null).body()).contains("\"id\":\"" + mentorId + "\"", "\"points\":10");
        assertThat(call("POST", "/mentor/questions/" + questionId + "/answer", answer, mentorToken).statusCode()).isEqualTo(409);
        assertThat(call("GET", "/mentor/score", null, mentorToken).body()).contains("\"points\":10");

        String preferredAt = Instant.now().plus(2, ChronoUnit.DAYS).toString();
        var booking = call("POST", "/lesson-requests", "{\"mentorId\":\"" + mentorId +
            "\",\"sectionNumber\":\"2.4\",\"preferredAt\":\"" + preferredAt +
            "\",\"note\":\"Хочу разобрать задачу\"}", studentToken);
        assertThat(booking.statusCode()).isEqualTo(201);
        assertThat(booking.body()).contains("\"status\":\"REQUESTED\"");
        assertThat(booking.body()).doesNotContain("studentEmail", "mentorEmail");
        String bookingId = field(booking.body(), "id");
        assertThat(call("GET", "/mentor/lesson-requests", null, mentorToken).body()).contains(bookingId);
        String mentorFeed = call("GET", "/notifications", null, mentorToken).body();
        assertThat(mentorFeed).contains("LESSON_REQUEST", "/mentor/lessons");
        String notificationId = field(mentorFeed, "id");
        assertThat(call("POST", "/notifications/" + notificationId + "/read", null, studentToken).statusCode())
            .isEqualTo(404);
        assertThat(call("POST", "/notifications/" + notificationId + "/read", null, mentorToken).statusCode())
            .isEqualTo(200);
        assertThat(call("POST", "/mentor/lesson-requests/" + bookingId + "/accept", "{}", studentToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/mentor/lesson-requests/" + bookingId + "/accept", "{}", mentorToken).body())
            .contains("\"status\":\"ACCEPTED\"");
        assertThat(call("POST", "/mentor/lesson-requests/" + bookingId + "/accept", "{}", mentorToken).statusCode()).isEqualTo(409);
        assertThat(call("GET", "/lesson-requests", null, studentToken).body()).contains(bookingId, "\"status\":\"ACCEPTED\"");
        assertThat(call("GET", "/notifications", null, studentToken).body())
            .contains("LESSON_DECISION", "Ментор согласился", "/book-lesson");
        assertThat(call("POST", "/notifications/read-all", null, studentToken).statusCode()).isEqualTo(204);
        assertThat(call("GET", "/notifications", null, studentToken).body()).contains("\"unreadCount\":0");
    }

    private HttpResponse<String> call(String method, String path, String body, String token) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1" + path))
            .header("Content-Type", "application/json");
        if (token != null) builder.header("Authorization", "Bearer " + token);
        builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        return HTTP.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String field(String json, String name) {
        var matcher = Pattern.compile("\\\"" + name + "\\\"\\s*:\\s*\\\"([^\\\"]+)\\\"").matcher(json);
        assertThat(matcher.find()).as("field %s", name).isTrue();
        return matcher.group(1);
    }
}
