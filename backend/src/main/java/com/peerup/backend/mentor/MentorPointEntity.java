package com.peerup.backend.mentor;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "mentor_points")
public class MentorPointEntity {
    @Id
    @Column(name = "question_id", length = 36)
    private String questionId;

    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;

    @Column(nullable = false)
    private int points;

    @Column(name = "awarded_at", nullable = false)
    private Instant awardedAt;

    protected MentorPointEntity() {}

    public MentorPointEntity(String questionId, String mentorId, int points) {
        this.questionId = questionId;
        this.mentorId = mentorId;
        this.points = points;
        this.awardedAt = Instant.now();
    }

    public String getMentorId() { return mentorId; }
    public int getPoints() { return points; }
}
