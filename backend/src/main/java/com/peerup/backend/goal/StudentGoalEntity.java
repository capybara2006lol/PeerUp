package com.peerup.backend.goal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "student_goals")
public class StudentGoalEntity {
    @Id @Column(length = 36)
    private String id;
    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;
    @Enumerated(EnumType.STRING) @Column(name = "goal_type", nullable = false, length = 30)
    private GoalType goalType;
    @Column(name = "subject_id", nullable = false, length = 80)
    private String subjectId;
    @Column(nullable = false, length = 120)
    private String title;
    @Column(name = "target_date")
    private LocalDate targetDate;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "archived_at")
    private Instant archivedAt;

    protected StudentGoalEntity() {}

    public StudentGoalEntity(String studentId, GoalType goalType, String subjectId, String title, LocalDate targetDate) {
        this.id = UUID.randomUUID().toString();
        this.studentId = studentId;
        this.goalType = goalType;
        this.subjectId = subjectId;
        this.title = title;
        this.targetDate = targetDate;
        this.createdAt = Instant.now();
    }

    public void archive() { archivedAt = Instant.now(); }
    public void restore() { archivedAt = null; }

    public String getId() { return id; }
    public String getStudentId() { return studentId; }
    public GoalType getGoalType() { return goalType; }
    public String getSubjectId() { return subjectId; }
    public String getTitle() { return title; }
    public LocalDate getTargetDate() { return targetDate; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getArchivedAt() { return archivedAt; }
}
