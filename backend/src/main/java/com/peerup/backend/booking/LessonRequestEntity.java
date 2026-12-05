package com.peerup.backend.booking;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "lesson_requests")
public class LessonRequestEntity {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;

    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;

    @Column(name = "section_number", nullable = false, length = 10)
    private String sectionNumber;

    @Column(name = "preferred_at", nullable = false)
    private Instant preferredAt;

    @Column(name = "note", length = 2000)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LessonRequestStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected LessonRequestEntity() {}

    public LessonRequestEntity(String studentId, String mentorId, String sectionNumber,
            Instant preferredAt, String note) {
        this.id = UUID.randomUUID().toString();
        this.studentId = studentId;
        this.mentorId = mentorId;
        this.sectionNumber = sectionNumber;
        this.preferredAt = preferredAt;
        this.note = note;
        this.status = LessonRequestStatus.REQUESTED;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public void setStatus(LessonRequestStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public void markCompleted() {
        this.completedAt = Instant.now();
        this.updatedAt = completedAt;
    }

    public String getId() { return id; }
    public String getStudentId() { return studentId; }
    public String getMentorId() { return mentorId; }
    public String getSectionNumber() { return sectionNumber; }
    public Instant getPreferredAt() { return preferredAt; }
    public String getNote() { return note; }
    public LessonRequestStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCompletedAt() { return completedAt; }
}
