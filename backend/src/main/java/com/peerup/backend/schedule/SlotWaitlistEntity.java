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
@Table(name = "slot_waitlist")
public class SlotWaitlistEntity {
    @Id @Column(length = 36)
    private String id;
    @Column(name = "mentor_id", nullable = false, length = 36)
    private String mentorId;
    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;
    @Column(name = "desired_starts_at", nullable = false)
    private Instant desiredStartsAt;
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;
    @Column(name = "section_number", nullable = false, length = 10)
    private String sectionNumber;
    @Column(length = 2000)
    private String note;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private SlotWaitlistStatus status;
    @Column(name = "queue_number", nullable = false)
    private long queueNumber;
    @Column(name = "assigned_booking_id", length = 36)
    private String assignedBookingId;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SlotWaitlistEntity() {}

    public SlotWaitlistEntity(String mentorId, String studentId, Instant startsAt, int durationMinutes,
            String sectionNumber, String note, long queueNumber) {
        this.id = UUID.randomUUID().toString();
        this.mentorId = mentorId;
        this.studentId = studentId;
        this.desiredStartsAt = startsAt;
        this.durationMinutes = durationMinutes;
        this.sectionNumber = sectionNumber;
        this.note = note;
        this.status = SlotWaitlistStatus.WAITING;
        this.queueNumber = queueNumber;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public void assign(String bookingId) { status = SlotWaitlistStatus.ASSIGNED; assignedBookingId = bookingId; updatedAt = Instant.now(); }
    public void cancel() { status = SlotWaitlistStatus.CANCELLED; updatedAt = Instant.now(); }

    public String getId() { return id; }
    public String getMentorId() { return mentorId; }
    public String getStudentId() { return studentId; }
    public Instant getDesiredStartsAt() { return desiredStartsAt; }
    public int getDurationMinutes() { return durationMinutes; }
    public String getSectionNumber() { return sectionNumber; }
    public String getNote() { return note; }
    public SlotWaitlistStatus getStatus() { return status; }
    public long getQueueNumber() { return queueNumber; }
    public String getAssignedBookingId() { return assignedBookingId; }
    public Instant getCreatedAt() { return createdAt; }
}
