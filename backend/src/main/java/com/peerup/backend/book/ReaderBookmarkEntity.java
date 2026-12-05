package com.peerup.backend.book;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "reader_bookmarks", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "book_id", "page_number"}))
public class ReaderBookmarkEntity {
    @Id @Column(length = 36) private String id;
    @Column(name = "user_id", nullable = false, length = 36) private String userId;
    @Column(name = "book_id", nullable = false, length = 36) private String bookId;
    @Column(name = "page_number", nullable = false) private int pageNumber;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    protected ReaderBookmarkEntity() {}
    public ReaderBookmarkEntity(String userId, String bookId, int pageNumber) {
        this.id = UUID.randomUUID().toString(); this.userId = userId; this.bookId = bookId;
        this.pageNumber = pageNumber; this.createdAt = Instant.now();
    }
    public String getId() { return id; }
    public String getUserId() { return userId; }
    public String getBookId() { return bookId; }
    public int getPageNumber() { return pageNumber; }
    public Instant getCreatedAt() { return createdAt; }
}
