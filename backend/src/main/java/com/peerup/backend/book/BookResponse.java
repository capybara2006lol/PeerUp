package com.peerup.backend.book;

import java.time.Instant;

public record BookResponse(String id, String title, String authors, String description,
        String subject, long pdfSize, boolean hasCover, boolean published, Instant createdAt) {
    public static BookResponse from(BookEntity book) {
        return new BookResponse(book.getId(), book.getTitle(), book.getAuthors(),
            book.getDescription(), book.getSubject(), book.getPdfSize(),
            book.getCoverStorageName() != null, book.isPublished(), book.getCreatedAt());
    }
}
