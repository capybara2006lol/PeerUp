package com.peerup.backend.notification;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationEntity, String> {
    List<NotificationEntity> findTop50ByRecipientIdOrderByCreatedAtDesc(String recipientId);
    List<NotificationEntity> findByRecipientIdAndReadAtIsNull(String recipientId);
    Optional<NotificationEntity> findByIdAndRecipientId(String id, String recipientId);
    long countByRecipientIdAndReadAtIsNull(String recipientId);
}
