package com.peerup.backend.auth;

import java.util.List;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank @Email @Size(max = 320) String email,
    @NotBlank @Size(min = 2, max = 80) String displayName,
    @NotBlank @Size(min = 12, max = 128) String password,
    Role selectedRole,
    String institution,
    String faculty,
    String program,
    Integer courseYear,
    String studyGoal,
    String professionalStatus,
    String experienceNote,
    List<Integer> expertiseChapters
) {}
