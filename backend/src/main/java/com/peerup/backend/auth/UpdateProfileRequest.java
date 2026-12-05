package com.peerup.backend.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(@NotBlank @Size(min = 2, max = 80) String displayName, @jakarta.validation.Valid Education education) {
    public record Education(@Size(max = 120) String institution, @Size(max = 120) String faculty,
        @Size(max = 160) String program, @jakarta.validation.constraints.Min(1)
        @jakarta.validation.constraints.Max(6) Integer courseYear,
        @jakarta.validation.constraints.Pattern(regexp = "EXAM|INTERNAL_EXAM|SKILLS|REVIEW|OTHER") String studyGoal) {}
}
