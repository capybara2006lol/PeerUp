package com.peerup.backend.auth;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthSessionRepository extends JpaRepository<AuthSessionEntity, String> {
    void deleteByUserId(String userId);
    long deleteByExpiresAtBefore(Instant time);
}
