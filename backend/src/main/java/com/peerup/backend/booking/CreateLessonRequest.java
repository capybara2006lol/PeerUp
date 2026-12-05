package com.peerup.backend.booking;

import java.time.Instant;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateLessonRequest(
    @NotBlank String mentorId,
    @NotBlank String sectionNumber,
    @NotNull @Future Instant preferredAt,
    @Size(max = 2000) String note
) {}
