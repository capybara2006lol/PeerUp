package com.peerup.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-mentor-profile-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=admin@mentor-profile.test",
    "app.superadmin.password=local-test-password-123"
})
class MentorProfileFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void mentorOwnsProfileAndStudentCanReviewOnlyAfterAnswer() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String student = call("POST", "/auth/register", "{\"email\":\"review-student-" + suffix +
            "@peerup.test\",\"displayName\":\"Студент\",\"password\":\"student-password-123\"}", null).body();
        String mentor = call("POST", "/auth/register", "{\"email\":\"review-mentor-" + suffix +
            "@peerup.test\",\"displayName\":\"Ментор\",\"password\":\"mentor-password-123\",\"selectedRole\":\"MENTOR\"}", null).body();
        String studentToken = field(student, "token");
        String mentorToken = field(mentor, "token");
        String mentorId = field(mentor, "id");
        String superToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@mentor-profile.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");

        assertThat(call("GET", "/mentors/" + mentorId, null, null).statusCode()).isEqualTo(404);
        assertThat(call("PATCH", "/admin/users/" + mentorId + "/role", "{\"role\":\"MENTOR\"}", superToken).statusCode()).isEqualTo(200);
        String profileFields = "{\"bio\":\"Объясняю статистику на примерах.\",\"achievements\":[{" +
            "\"title\":\"Победа в олимпиаде\",\"organization\":\"Университет\",\"year\":2025}]," +
            "\"certificates\":[{\"title\":\"Statistics Certificate\",\"organization\":\"University\",\"year\":2024," +
            "\"url\":\"https://example.org/certificate\"}]}";
        assertThat(call("PATCH", "/mentor/profile", profileFields, studentToken).statusCode()).isEqualTo(403);
        var saved = call("PATCH", "/mentor/profile", profileFields, mentorToken);
        assertThat(saved.statusCode()).isEqualTo(200);
        assertThat(saved.body()).contains("Объясняю статистику", "Победа в олимпиаде", "Statistics Certificate");
        assertThat(call("PATCH", "/mentor/profile", "{\"bio\":\"\",\"certificates\":[{\"title\":\"Invalid\",\"url\":\"javascript:alert(1)\"}]}", mentorToken).statusCode()).isEqualTo(400);
        var replaced = call("PATCH", "/mentor/profile", "{\"bio\":\"Новый текст\",\"achievements\":[],\"certificates\":[]}", mentorToken);
        assertThat(replaced.statusCode()).isEqualTo(200);
        assertThat(replaced.body()).contains("Новый текст", "\"achievements\":[]", "\"certificates\":[]");
        assertThat(call("PATCH", "/mentor/profile", profileFields, mentorToken).statusCode()).isEqualTo(200);

        var publicProfile = call("GET", "/mentors/" + mentorId, null, null);
        assertThat(publicProfile.statusCode()).isEqualTo(200);
        assertThat(publicProfile.body()).doesNotContain("review-mentor-" + suffix + "@peerup.test");
        assertThat(publicProfile.body()).contains("\"canReview\":false", "\"reviewCount\":0");
        String review = "{\"rating\":5,\"text\":\"Очень понятно объяснил решение задачи.\"}";
        assertThat(call("PUT", "/mentors/" + mentorId + "/review", review, studentToken).statusCode()).isEqualTo(403);
        assertThat(call("PUT", "/mentors/" + mentorId + "/review", review, mentorToken).statusCode()).isEqualTo(403);

        String question = call("POST", "/questions",
            "{\"section\":\"2.4\",\"text\":\"Помогите разобраться с медианой в задаче?\"}", studentToken).body();
        String questionId = field(question, "id");
        assertThat(call("POST", "/mentor/questions/" + questionId + "/answer",
            "{\"answer\":\"Медиана — среднее положение после сортировки набора наблюдений.\"}", mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/mentors/" + mentorId, null, studentToken).body()).contains("\"canReview\":true");
        assertThat(call("PUT", "/mentors/" + mentorId + "/review",
            "{\"rating\":6,\"text\":\"Очень понятно объяснил решение задачи.\"}", studentToken).statusCode()).isEqualTo(400);
        var first = call("PUT", "/mentors/" + mentorId + "/review", review, studentToken);
        assertThat(first.statusCode()).isEqualTo(200);
        assertThat(first.body()).contains("\"averageRating\":5.0", "\"reviewCount\":1", "Очень понятно объяснил");
        assertThat(call("GET", "/notifications", null, mentorToken).body())
            .contains("MENTOR_REVIEW", "/mentors/" + mentorId);
        var edited = call("PUT", "/mentors/" + mentorId + "/review",
            "{\"rating\":3,\"text\":\"Объяснение помогло разобраться в задаче.\"}", studentToken);
        assertThat(edited.statusCode()).isEqualTo(200);
        assertThat(edited.body()).contains("\"averageRating\":3.0", "\"reviewCount\":1");
        assertThat(call("GET", "/mentors/leaderboard", null, null).body())
            .contains("\"id\":\"" + mentorId + "\"", "\"averageRating\":3.0");

        String lessonStudent = call("POST", "/auth/register", "{\"email\":\"lesson-student-" + suffix +
            "@peerup.test\",\"displayName\":\"Другой студент\",\"password\":\"student-password-123\"}", null).body();
        String lessonStudentToken = field(lessonStudent, "token");
        String lesson = call("POST", "/lesson-requests", "{\"mentorId\":\"" + mentorId +
            "\",\"sectionNumber\":\"2.4\",\"preferredAt\":\"" + Instant.now().plusSeconds(3600) + "\"}",
            lessonStudentToken).body();
        String lessonId = field(lesson, "id");
        assertThat(call("POST", "/mentor/lesson-requests/" + lessonId + "/accept", null, mentorToken).statusCode()).isEqualTo(200);
        assertThat(call("PUT", "/mentors/" + mentorId + "/review", review, lessonStudentToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/mentor/lesson-requests/" + lessonId + "/complete", null, mentorToken).statusCode()).isEqualTo(409);
        jdbc.update("UPDATE lesson_requests SET preferred_at = ? WHERE id = ?",
            Timestamp.from(Instant.now().minusSeconds(3600)), lessonId);
        assertThat(call("POST", "/mentor/lesson-requests/" + lessonId + "/complete", null, studentToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/mentor/lesson-requests/" + lessonId + "/complete", null, mentorToken).body())
            .contains("\"completedAt\":");
        assertThat(call("GET", "/mentors/" + mentorId, null, lessonStudentToken).body()).contains("\"canReview\":true");
        assertThat(call("PUT", "/mentors/" + mentorId + "/review", review, lessonStudentToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/notifications", null, lessonStudentToken).body())
            .contains("LESSON_COMPLETED", "/mentors/" + mentorId);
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
