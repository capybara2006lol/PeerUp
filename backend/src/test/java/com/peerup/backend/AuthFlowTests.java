package com.peerup.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-auth-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=admin@peerup.test",
    "peerup.recovery.from=support@peerup.test",
    "app.superadmin.password=local-test-password-123"
})
class AuthFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int port;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    org.springframework.mail.javamail.JavaMailSender mail;

    @org.springframework.beans.factory.annotation.Autowired
    org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Test
    void resetLinkIsShortLivedSingleUseAndRevokesSessions() throws Exception {
        String email = "reset-" + UUID.randomUUID() + "@peerup.test";
        String original = "old-test-password";
        var account = register(email, "Студент", original, "");
        String address = "{\"email\":\"" + email + "\"}";
        assertThat(call("POST", "/auth/forgot-password", address, null).statusCode()).isEqualTo(202);
        assertThat(call("POST", "/auth/forgot-password", address, null).statusCode()).isEqualTo(202);
        assertThat(call("POST", "/auth/forgot-password", "{\"email\":\"unknown@peerup.test\"}", null).statusCode()).isEqualTo(202);
        var captured = org.mockito.ArgumentCaptor.forClass(org.springframework.mail.SimpleMailMessage.class);
        org.mockito.Mockito.verify(mail, org.mockito.Mockito.timeout(5000)).send(captured.capture());
        var matcher = Pattern.compile("#token=([A-Za-z0-9_-]{43})").matcher(captured.getValue().getText());
        assertThat(matcher.find()).isTrue();
        String body = "{\"token\":\"" + matcher.group(1) + "\",\"password\":\"new-test-password\"}";
        assertThat(call("POST", "/auth/reset-password", body.replace("new-test-password", "short"), null).statusCode()).isEqualTo(400);
        assertThat(call("POST", "/auth/reset-password", body, null).statusCode()).isEqualTo(204);
        assertThat(call("POST", "/auth/reset-password", body, null).statusCode()).isEqualTo(400);
        assertThat(call("GET", "/auth/me", null, field(account, "token")).statusCode()).isEqualTo(401);
        String login = "{\"email\":\"" + email + "\",\"password\":\"new-test-password\"}";
        assertThat(call("POST", "/auth/login", login.replace("new-test-password",original), null).statusCode()).isEqualTo(401);
        assertThat(call("POST", "/auth/login", login, null).statusCode()).isEqualTo(200);
        org.mockito.Mockito.clearInvocations(mail);
        assertThat(call("POST", "/auth/forgot-password", address, null).statusCode()).isEqualTo(202);
        org.mockito.Mockito.verify(mail, org.mockito.Mockito.timeout(5000)).send(captured.capture());
        matcher = Pattern.compile("#token=([A-Za-z0-9_-]{43})").matcher(captured.getValue().getText());
        assertThat(matcher.find()).isTrue();
        jdbc.update("UPDATE users SET reset_expires_at = ? WHERE email = ?", java.sql.Timestamp.from(Instant.now().minusSeconds(1)),email);
        assertThat(call("POST", "/auth/reset-password", "{\"token\":\"" + matcher.group(1) + "\",\"password\":\"another-test-password\"}", null).statusCode()).isEqualTo(400);
    }

    @Test
    void mentorChoiceRequiresAdministratorApproval() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String application = register("applicant-" + suffix + "@peerup.test", "Будущий ментор",
            "student-password-123", ",\"selectedRole\":\"MENTOR\"");
        String applicantToken = field(application, "token");
        String applicantId = field(application, "id");
        assertThat(Duration.between(Instant.now(), Instant.parse(field(application, "expiresAt"))).toHours())
            .isBetween(119L, 120L);
        assertThat(application).contains("\"role\":\"STUDENT\"", "\"mentorRequestStatus\":\"PENDING\"");
        assertThat(call("GET", "/mentor/questions", null, applicantToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/auth/mentor-request", "{}", applicantToken).statusCode()).isEqualTo(409);
        assertThat(call("POST", "/auth/register",
            "{\"email\":\"invalid-" + suffix + "@peerup.test\",\"displayName\":\"Нельзя\",\"password\":\"student-password-123\",\"selectedRole\":\"ADMIN\"}", null).statusCode()).isEqualTo(400);

        String superToken = field(call("POST", "/auth/login",
            "{\"email\":\"admin@peerup.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        assertThat(call("GET", "/admin/users", null, superToken).body()).contains("\"mentorRequestStatus\":\"PENDING\"");
        assertThat(call("POST", "/admin/users/" + applicantId + "/mentor-request/reject", "{}", applicantToken).statusCode()).isEqualTo(403);
        assertThat(call("POST", "/admin/users/" + applicantId + "/mentor-request/reject", "{}", superToken).body())
            .contains("\"mentorRequestStatus\":\"REJECTED\"");
        assertThat(call("POST", "/auth/mentor-request", "{}", applicantToken).body())
            .contains("\"mentorRequestStatus\":\"PENDING\"");
        assertThat(call("PATCH", "/admin/users/" + applicantId + "/role", "{\"role\":\"MENTOR\"}", superToken).body())
            .contains("\"role\":\"MENTOR\"", "\"mentorRequestStatus\":null");
        assertThat(call("GET", "/mentor/questions", null, applicantToken).statusCode()).isEqualTo(200);
        assertThat(call("POST", "/auth/mentor-request", "{}", applicantToken).statusCode()).isEqualTo(409);
    }

    @Test
    void rolePermissionsAndQuestionOwnershipAreEnforcedByServer() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String first = register("first-" + suffix + "@peerup.test", "Первый студент", "student-password-123",
            ",\"role\":\"SUPERADMIN\"");
        String second = register("second-" + suffix + "@peerup.test", "Второй студент", "student-password-123", "");
        String firstToken = field(first, "token");
        String secondToken = field(second, "token");
        String firstId = field(first, "id");
        String secondId = field(second, "id");

        assertThat(first).contains("\"role\":\"STUDENT\"");
        var profile = call("PATCH", "/auth/me", "{\"displayName\":\"Новое имя\"}", firstToken);
        assertThat(profile.statusCode()).isEqualTo(200);
        assertThat(profile.body()).contains("\"displayName\":\"Новое имя\"");
        assertThat(call("GET", "/auth/me", null, firstToken).body()).contains("\"displayName\":\"Новое имя\"");
        assertThat(call("PATCH", "/auth/me", "{\"displayName\":\"  \"}", firstToken).statusCode()).isEqualTo(400);
        assertThat(call("PATCH", "/auth/me", "{\"displayName\":\"Чужое имя\"}", null).statusCode()).isEqualTo(401);
        assertThat(call("GET", "/questions", null, null).statusCode()).isEqualTo(401);
        assertThat(call("GET", "/mentor/questions", null, firstToken).statusCode()).isEqualTo(403);
        assertThat(call("GET", "/admin/users", null, firstToken).statusCode()).isEqualTo(403);

        var posted = call("POST", "/questions",
            "{\"studentId\":\"" + secondId + "\",\"section\":\"2.4\",\"text\":\"Почему медиана отличается от среднего?\"}", firstToken);
        assertThat(posted.statusCode()).isEqualTo(201);
        assertThat(posted.body()).contains("\"studentId\":\"" + firstId + "\"");
        String questionId = field(posted.body(), "id");
        assertThat(call("GET", "/questions/" + questionId, null, secondToken).statusCode()).isEqualTo(404);
        assertThat(call("GET", "/questions/" + questionId, null, firstToken).statusCode()).isEqualTo(200);

        String superLogin = call("POST", "/auth/login",
            "{\"email\":\"admin@peerup.test\",\"password\":\"local-test-password-123\"}", null).body();
        String superToken = field(superLogin, "token");
        String superId = field(superLogin, "id");
        var promoted = call("PATCH", "/admin/users/" + secondId + "/role", "{\"role\":\"MENTOR\"}", superToken);
        assertThat(promoted.statusCode()).isEqualTo(200);
        assertThat(promoted.body()).contains("\"role\":\"MENTOR\"");
        assertThat(call("GET", "/mentor/questions", null, secondToken).statusCode()).isEqualTo(200);
        assertThat(call("POST", "/questions", "{\"section\":\"2.4\",\"text\":\"A new question to test roles\"}", secondToken).statusCode()).isEqualTo(403);

        assertThat(call("PATCH", "/admin/users/" + secondId + "/role", "{\"role\":\"TEACHER\"}", superToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/mentor/questions", null, secondToken).statusCode()).isEqualTo(200);
        var answered = call("POST", "/mentor/questions/" + questionId + "/answer",
            "{\"answer\":\"Медиана берёт центральное значение, а среднее зависит от всех чисел.\"}", secondToken);
        assertThat(answered.statusCode()).isEqualTo(200);
        assertThat(answered.body()).contains("\"answeredByUserId\":\"" + secondId + "\"");

        String third = register("third-" + suffix + "@peerup.test", "Администратор", "student-password-123", "");
        String adminId = field(third, "id");
        String adminToken = field(third, "token");
        assertThat(call("PATCH", "/admin/users/" + adminId + "/role", "{\"role\":\"ADMIN\"}", superToken).statusCode()).isEqualTo(200);
        var visibleUsers = call("GET", "/admin/users", null, adminToken);
        assertThat(visibleUsers.statusCode()).isEqualTo(200);
        assertThat(visibleUsers.body()).contains("first-" + suffix + "@peerup.test");
        assertThat(visibleUsers.body()).doesNotContain("admin@peerup.test", "third-" + suffix + "@peerup.test");
        assertThat(call("PATCH", "/admin/users/" + firstId + "/role", "{\"role\":\"MENTOR\"}", adminToken).statusCode()).isEqualTo(200);
        assertThat(call("GET", "/mentor/questions", null, firstToken).statusCode()).isEqualTo(200);
        assertThat(call("PATCH", "/admin/users/" + firstId + "/role", "{\"role\":\"ADMIN\"}", adminToken).statusCode()).isEqualTo(403);
        assertThat(call("PATCH", "/admin/users/" + firstId + "/role", "{\"role\":\"SUPERADMIN\"}", adminToken).statusCode()).isEqualTo(403);
        assertThat(call("PATCH", "/admin/users/" + superId + "/role", "{\"role\":\"STUDENT\"}", adminToken).statusCode()).isEqualTo(403);
        assertThat(call("PATCH", "/admin/users/" + adminId + "/role", "{\"role\":\"STUDENT\"}", adminToken).statusCode()).isEqualTo(409);
        assertThat(call("PATCH", "/admin/users/" + superId + "/role", "{\"role\":\"STUDENT\"}", superToken).statusCode()).isEqualTo(409);

        assertThat(call("POST", "/auth/logout", "{}", firstToken).statusCode()).isEqualTo(204);
        assertThat(call("GET", "/questions", null, firstToken).statusCode()).isEqualTo(401);
    }

    private String register(String email, String name, String password, String extra) throws Exception {
        var response = call("POST", "/auth/register", "{\"email\":\"" + email + "\",\"displayName\":\"" + name +
            "\",\"password\":\"" + password + "\"" + extra + "}", null);
        assertThat(response.statusCode()).isEqualTo(200);
        return response.body();
    }

    private HttpResponse<String> call(String method, String path, String body, String token) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1" + path))
            .header("Content-Type", "application/json");
        if (token != null) builder.header("Authorization", "Bearer " + token);
        builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        return HTTP.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String field(String json, String name) {
        Matcher matcher = Pattern.compile("\\\"" + name + "\\\"\\s*:\\s*\\\"([^\\\"]+)\\\"").matcher(json);
        assertThat(matcher.find()).as("field %s in %s", name, json).isTrue();
        return matcher.group(1);
    }
}
