package com.peerup.backend;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import com.peerup.backend.book.BookFileRepository;
import com.peerup.backend.book.BookFileChunkRepository;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:h2:mem:peerup-books-test;DB_CLOSE_DELAY=-1",
    "app.superadmin.email=book-admin@peerup.test",
    "app.superadmin.password=local-test-password-123",
    "app.books.directory=./target/book-test-storage"
})
class BookFlowTests {
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int port;
    @Autowired private BookFileRepository bookFiles;
    @Autowired private BookFileChunkRepository bookChunks;

    @Test
    void adminsUploadAndPublishBooksWhileStudentsCanOnlyReadPublishedFiles() throws Exception {
        String adminToken = field(json("POST", "/auth/login",
            "{\"email\":\"book-admin@peerup.test\",\"password\":\"local-test-password-123\"}", null).body(), "token");
        String studentToken = field(json("POST", "/auth/register",
            "{\"email\":\"reader-" + UUID.randomUUID() + "@peerup.test\",\"displayName\":\"Студент\",\"password\":\"student-password-123\"}", null).body(), "token");

        assertThat(get("/admin/books", null).statusCode()).isEqualTo(401);
        assertThat(get("/admin/books", studentToken).statusCode()).isEqualTo(403);
        assertThat(upload(studentToken, "%PDF-1.4\nexample").statusCode()).isEqualTo(403);
        assertThat(upload(adminToken, "not a pdf").statusCode()).isEqualTo(400);

        var created = upload(adminToken, "%PDF-1.4\nexample");
        assertThat(created.statusCode()).isEqualTo(201);
        String id = field(created.body(), "id");
        assertThat(bookFiles.findById(id)).isPresent();
        assertThat(bookChunks.findByBookIdOrderByPositionAsc(id)).hasSize(1);
        assertThat(bookChunks.findByBookIdOrderByPositionAsc(id).get(0).getData())
            .isEqualTo("%PDF-1.4\nexample".getBytes(StandardCharsets.UTF_8));
        assertThat(created.body()).contains("\"title\":\"Учебная книга\"", "\"published\":true");
        assertThat(get("/books", null).body()).contains(id);
        assertThat(get("/books/" + id + "/pdf", null).body()).startsWith("%PDF-1.4");
        var ranged = HTTP.send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port
            + "/api/v1/books/" + id + "/pdf")).header("Range", "bytes=0-4").GET().build(),
            HttpResponse.BodyHandlers.ofString());
        assertThat(ranged.statusCode()).isEqualTo(206);
        assertThat(ranged.body()).isEqualTo("%PDF-");
        assertThat(get("/books/" + id + "/cover", null).statusCode()).isEqualTo(404);

        assertThat(json("PATCH", "/admin/books/" + id + "/published", "{\"published\":false}", studentToken).statusCode()).isEqualTo(403);
        assertThat(json("PATCH", "/admin/books/" + id + "/published", "{\"published\":false}", adminToken).statusCode()).isEqualTo(200);
        assertThat(get("/books", null).body()).doesNotContain(id);
        assertThat(get("/books/" + id + "/pdf", null).statusCode()).isEqualTo(404);
        assertThat(get("/admin/books", adminToken).body()).contains(id);
        assertThat(json("PATCH", "/admin/books/" + id + "/published", "{\"published\":true}", adminToken).statusCode()).isEqualTo(200);
        assertThat(get("/books/" + id, null).statusCode()).isEqualTo(200);
    }

    private HttpResponse<String> upload(String token, String content) throws Exception {
        String boundary = "peerup-" + UUID.randomUUID();
        var output = new ByteArrayOutputStream();
        for (String[] field : new String[][] {
            {"title", "Учебная книга"}, {"authors", "И. Автор"},
            {"description", "Краткое описание учебной книги."}, {"subject", "Статистика"}
        }) {
            output.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + field[0] + "\"\r\n\r\n" + field[1] + "\r\n").getBytes(StandardCharsets.UTF_8));
        }
        output.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"pdf\"; filename=\"book.pdf\"\r\nContent-Type: application/pdf\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        output.write(content.getBytes(StandardCharsets.UTF_8));
        output.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/admin/books"))
            .header("Content-Type", "multipart/form-data; boundary=" + boundary)
            .header("Authorization", "Bearer " + token)
            .POST(HttpRequest.BodyPublishers.ofByteArray(output.toByteArray())).build();
        return HTTP.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        return json("GET", path, null, token);
    }

    private HttpResponse<String> json(String method, String path, String body, String token) throws Exception {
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
