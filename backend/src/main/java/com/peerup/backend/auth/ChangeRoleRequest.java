package com.peerup.backend.auth;

import jakarta.validation.constraints.NotNull;

public record ChangeRoleRequest(@NotNull Role role) {}
