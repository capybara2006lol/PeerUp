package com.peerup.backend.book;

import java.util.List;

import com.peerup.backend.auth.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/admin/books")
public class AdminBookController {
    private final BookService books;

    public AdminBookController(BookService books) { this.books = books; }

    @GetMapping
    public List<BookResponse> all() { return books.allBooks(); }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public BookResponse upload(@AuthenticationPrincipal CurrentUser actor,
            @RequestParam String title, @RequestParam String authors,
            @RequestParam String description, @RequestParam String subject,
            @RequestPart("pdf") MultipartFile pdf,
            @RequestPart(value = "cover", required = false) MultipartFile cover) {
        return books.upload(title, authors, description, subject, pdf, cover, actor.id());
    }

    @PatchMapping("/{id}/published")
    public BookResponse setPublished(@PathVariable String id, @Valid @RequestBody PublishBookRequest request) {
        return books.setPublished(id, request.published());
    }
}
