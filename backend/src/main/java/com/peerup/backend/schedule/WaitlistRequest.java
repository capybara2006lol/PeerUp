package com.peerup.backend.schedule;

import java.time.Instant;

public record WaitlistRequest(String mentorId, Instant startsAt, Integer durationMinutes,
                              String sectionNumber, String note) {}
