package com.peerup.backend.auth;

import java.time.Instant;

public record AuthResponse(String token, CurrentUser user, Instant expiresAt) {}
