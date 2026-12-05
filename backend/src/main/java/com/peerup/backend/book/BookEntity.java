package com.peerup.backend.book;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "books")
public class BookEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 250)
    private String authors;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(nullable = false, length = 120)
    private String subject;

    @Column(name = "pdf_storage_name", nullable = false, unique = true, length = 80)
    private String pdfStorageName;

    @Column(name = "cover_storage_name", length = 80)
    private String coverStorageName;

    @Column(name = "pdf_size", nullable = false)
    private long pdfSize;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "uploaded_by_user_id", nullable = false, length = 36)
    private String uploadedByUserId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected BookEntity() {}

    public BookEntity(String title, String authors, String description, String subject,
            String pdfStorageName, String coverStorageName, long pdfSize, String uploadedByUserId) {
        this.id = UUID.randomUUID().toString();
        this.title = title;
        this.authors = authors;
        this.description = description;
        this.subject = subject;
        this.pdfStorageName = pdfStorageName;
        this.coverStorageName = coverStorageName;
        this.pdfSize = pdfSize;
        this.published = true;
        this.uploadedByUserId = uploadedByUserId;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getAuthors() { return authors; }
    public String getDescription() { return description; }
    public String getSubject() { return subject; }
    public String getPdfStorageName() { return pdfStorageName; }
    public String getCoverStorageName() { return coverStorageName; }
    public long getPdfSize() { return pdfSize; }
    public boolean isPublished() { return published; }
    public String getUploadedByUserId() { return uploadedByUserId; }
    public Instant getCreatedAt() { return createdAt; }
    public void setPublished(boolean published) { this.published = published; }
}
