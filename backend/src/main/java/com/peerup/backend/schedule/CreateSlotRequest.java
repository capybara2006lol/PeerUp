package com.peerup.backend.schedule;

import java.time.Instant;

public record CreateSlotRequest(Instant startsAt, Integer durationMinutes) {}
