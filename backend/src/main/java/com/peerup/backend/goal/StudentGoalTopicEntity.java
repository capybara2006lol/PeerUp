package com.peerup.backend.goal;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "student_goal_topics")
public class StudentGoalTopicEntity {
    @Id @Column(length = 36)
    private String id;
    @Column(name = "goal_id", nullable = false, length = 36)
    private String goalId;
    @Column(name = "section_number", nullable = false, length = 10)
    private String sectionNumber;
    @Column(nullable = false)
    private int position;
    @Column(name = "completed_at")
    private Instant completedAt;

    protected StudentGoalTopicEntity() {}

    public StudentGoalTopicEntity(String goalId, String sectionNumber, int position) {
        this.id = UUID.randomUUID().toString();
        this.goalId = goalId;
        this.sectionNumber = sectionNumber;
        this.position = position;
    }

    public void setCompleted(boolean completed) { completedAt = completed ? Instant.now() : null; }

    public String getId() { return id; }
    public String getGoalId() { return goalId; }
    public String getSectionNumber() { return sectionNumber; }
    public int getPosition() { return position; }
    public Instant getCompletedAt() { return completedAt; }
}
