package com.peerup.backend.booking;

import java.time.Instant;

public record LessonRequestResponse(
    String id,
    String studentId,
    String studentName,
    String mentorId,
    String mentorName,
    String sectionNumber,
    Instant preferredAt,
    String note,
    LessonRequestStatus status,
    Instant createdAt,
    Instant completedAt
) {}
