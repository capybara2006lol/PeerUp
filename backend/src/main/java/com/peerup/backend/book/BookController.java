package com.peerup.backend.book;

import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/books")
public class BookController {
    private final BookService books;

    public BookController(BookService books) { this.books = books; }

    @GetMapping
    public List<BookResponse> all() { return books.publishedBooks(); }

    @GetMapping("/{id}")
    public BookResponse one(@PathVariable String id) { return books.publishedBook(id); }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<Resource> pdf(@PathVariable String id) {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).cacheControl(CacheControl.noStore())
            .header(HttpHeaders.ACCEPT_RANGES, "bytes")
            .body(books.pdf(id));
    }

    @GetMapping("/{id}/cover")
    public ResponseEntity<Resource> cover(@PathVariable String id) {
        var cover = books.cover(id);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(cover.contentType()))
            .cacheControl(CacheControl.noStore()).body(cover.resource());
    }
}
