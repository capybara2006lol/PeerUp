package com.peerup.backend.schedule;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "mentor_slots")
public class MentorSlotEntity {
    @Id @Column(length = 36)
    private String id;
    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;
    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;
    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private MentorSlotStatus status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected MentorSlotEntity() {}

    public MentorSlotEntity(String mentorId, Instant startsAt, int durationMinutes) {
        this.id = UUID.randomUUID().toString();
        this.mentorId = mentorId;
        this.startsAt = startsAt;
        this.durationMinutes = durationMinutes;
        this.endsAt = startsAt.plusSeconds(durationMinutes * 60L);
        this.status = MentorSlotStatus.OPEN;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public void setStatus(MentorSlotStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public void extendTo(int minutes) {
        this.durationMinutes = minutes;
        this.endsAt = startsAt.plusSeconds(minutes * 60L);
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public String getMentorId() { return mentorId; }
    public Instant getStartsAt() { return startsAt; }
    public Instant getEndsAt() { return endsAt; }
    public int getDurationMinutes() { return durationMinutes; }
    public MentorSlotStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
