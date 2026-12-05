package com.peerup.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-goals-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=admin@goals.test",
    "app.superadmin.password=local-test-password-123"
})
class StudentGoalFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    @Value("${local.server.port}") private int port;

    @Test
    void studentsOwnPlansAndCanTrackAndArchiveTopics() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String student = register("student-" + suffix, false);
        String other = register("other-" + suffix, false);
        String mentor = register("mentor-" + suffix, true);
        String studentToken = field(student, "token");
        String otherToken = field(other, "token");
        String mentorToken = field(mentor, "token");
        String mentorId = field(mentor, "id");
        String adminToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@goals.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        assertThat(call("PATCH", "/admin/users/" + mentorId + "/role", "{\"role\":\"MENTOR\"}",
            adminToken).statusCode()).isEqualTo(200);

        assertThat(call("GET", "/goals", null, null).statusCode()).isEqualTo(401);
        assertThat(call("GET", "/goals", null, mentorToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/goals", "{\"goalType\":\"TOPIC_REVIEW\",\"subjectId\":\"statistics\",\"sectionNumbers\":[]}",
            studentToken).statusCode()).isEqualTo(400);
        assertThat(call("POST", "/goals", "{\"goalType\":\"SUBJECT_EXAM\",\"subjectId\":\"unknown\",\"sectionNumbers\":[\"1.1\"]}",
            studentToken).statusCode()).isEqualTo(400);
        assertThat(call("POST", "/goals", "{\"goalType\":\"SUBJECT_EXAM\",\"subjectId\":\"statistics\",\"sectionNumbers\":[\"99.9\"]}",
            studentToken).statusCode()).isEqualTo(400);

        String goal = call("POST", "/goals", "{\"goalType\":\"SUBJECT_EXAM\",\"subjectId\":\"statistics\"," +
            "\"title\":\"Экзамен по статистике\",\"targetDate\":\"2027-05-20\"," +
            "\"sectionNumbers\":[\"1.1\",\"1.2\"]}", studentToken).body();
        String id = field(goal, "id");
        assertThat(goal).contains("\"totalCount\":2", "\"completedCount\":0", "\"targetDate\":\"2027-05-20\"");
        assertThat(call("GET", "/goals", null, studentToken).body()).contains(id);
        assertThat(call("GET", "/goals", null, otherToken).body()).doesNotContain(id);
        assertThat(call("GET", "/goals/" + id, null, otherToken).statusCode()).isEqualTo(404);
        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":true}", otherToken).statusCode()).isEqualTo(404);
        assertThat(call("PUT", "/goals/" + id + "/topics/2.4", "{\"completed\":true}", studentToken).statusCode()).isEqualTo(404);

        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":true}", studentToken).body())
            .contains("\"completedCount\":1");
        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":true}", studentToken).body())
            .contains("\"completedCount\":1");
        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":false}", studentToken).body())
            .contains("\"completedCount\":0");
        assertThat(call("POST", "/goals/" + id + "/archive", null, studentToken).body())
            .contains("\"archivedAt\":\"");
        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":true}", studentToken).statusCode())
            .isEqualTo(409);
        assertThat(call("POST", "/goals/" + id + "/restore", null, studentToken).body())
            .contains("\"archivedAt\":null");
        assertThat(call("PUT", "/goals/" + id + "/topics/1.1", "{\"completed\":true}", studentToken).statusCode())
            .isEqualTo(200);
        assertThat(call("PUT", "/goals/" + id + "/topics/1.2", "{\"completed\":true}", studentToken).body())
            .contains("\"completedCount\":2");

        for (String type : new String[]{"INTERNAL_EXAM", "SKILL_BUILDING", "TOPIC_REVIEW"}) {
            assertThat(call("POST", "/goals", "{\"goalType\":\"" + type +
                "\",\"subjectId\":\"statistics\",\"sectionNumbers\":[\"2.4\"]}", studentToken).statusCode())
                .isEqualTo(201);
        }
    }

    private String register(String prefix, boolean mentor) throws Exception {
        return call("POST", "/auth/register", "{\"email\":\"" + prefix + "@peerup.test\"," +
            "\"displayName\":\"Пользователь\",\"password\":\"test-password-123\"" +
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
