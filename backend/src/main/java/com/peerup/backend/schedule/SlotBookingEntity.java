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
@Table(name = "slot_bookings")
public class SlotBookingEntity {
    @Id @Column(length = 36)
    private String id;
    @Column(name = "slot_id", nullable = false, length = 36)
    private String slotId;
    @Column(name = "student_id", nullable = false, length = 36)
    private String studentId;
    @Column(name = "section_number", nullable = false, length = 10)
    private String sectionNumber;
    @Column(length = 2000)
    private String note;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private SlotBookingStatus status;
    @Column(name = "zoom_url", length = 500)
    private String zoomUrl;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Column(name = "completed_at")
    private Instant completedAt;

    protected SlotBookingEntity() {}

    public SlotBookingEntity(String slotId, String studentId, String sectionNumber, String note) {
        this.id = UUID.randomUUID().toString();
        this.slotId = slotId;
        this.studentId = studentId;
        this.sectionNumber = sectionNumber;
        this.note = note;
        this.status = SlotBookingStatus.CONFIRMED;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public void cancel() { status = SlotBookingStatus.CANCELLED; updatedAt = Instant.now(); }
    public void complete() { status = SlotBookingStatus.COMPLETED; completedAt = Instant.now(); updatedAt = completedAt; }
    public void setZoomUrl(String url) { zoomUrl = url; updatedAt = Instant.now(); }

    public String getId() { return id; }
    public String getSlotId() { return slotId; }
    public String getStudentId() { return studentId; }
    public String getSectionNumber() { return sectionNumber; }
    public String getNote() { return note; }
    public SlotBookingStatus getStatus() { return status; }
    public String getZoomUrl() { return zoomUrl; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCompletedAt() { return completedAt; }
}
