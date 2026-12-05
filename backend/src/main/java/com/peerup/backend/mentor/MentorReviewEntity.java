package com.peerup.backend.mentor;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "mentor_reviews", uniqueConstraints = @UniqueConstraint(columnNames = { "mentor_id", "student_id" }))
public class MentorReviewEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;

    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;

    @Column(nullable = false)
    private int rating;

    @Column(name = "review_text", nullable = false, length = 2000)
    private String text;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected MentorReviewEntity() {}

    public MentorReviewEntity(String mentorId, String studentId, int rating, String text) {
        this.id = UUID.randomUUID().toString();
        this.mentorId = mentorId;
        this.studentId = studentId;
        this.createdAt = Instant.now();
        update(rating, text);
    }

    public void update(int rating, String text) {
        this.rating = rating;
        this.text = text;
        this.updatedAt = Instant.now();
    }

    public String getStudentId() { return studentId; }
    public int getRating() { return rating; }
    public String getText() { return text; }
    public Instant getCreatedAt() { return createdAt; }
}
