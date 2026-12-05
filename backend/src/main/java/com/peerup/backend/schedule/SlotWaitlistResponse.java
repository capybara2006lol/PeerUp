package com.peerup.backend.schedule;

import java.time.Instant;

public record SlotWaitlistResponse(String id, String mentorId, String mentorName, String studentId, String studentName,
                                   Instant startsAt, int durationMinutes, String sectionNumber, String note,
                                   SlotWaitlistStatus status, Long position, String assignedBookingId,
                                   Instant createdAt) {}
