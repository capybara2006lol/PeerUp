package com.peerup.backend.schedule;

import java.time.Instant;

public record SlotBookingResponse(String id, String slotId, String mentorId, String mentorName,
                                  String studentId, String studentName, String sectionNumber, String note,
                                  Instant startsAt, Instant endsAt, int durationMinutes,
                                  SlotBookingStatus status, String zoomUrl, Instant createdAt, Instant completedAt) {}
