package com.peerup.backend.schedule;

import java.time.Instant;

public record MentorSlotResponse(String id, String mentorId, Instant startsAt, Instant endsAt,
                                 int durationMinutes, MentorSlotStatus status) {
    public static MentorSlotResponse from(MentorSlotEntity slot) {
        return new MentorSlotResponse(slot.getId(), slot.getMentorId(), slot.getStartsAt(), slot.getEndsAt(),
            slot.getDurationMinutes(), slot.getStatus());
    }
}
