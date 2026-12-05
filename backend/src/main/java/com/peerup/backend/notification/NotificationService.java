package com.peerup.backend.notification;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class NotificationService {
    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) { this.repository = repository; }

    @Transactional
    public void send(String recipientId, String type, String title, String body, String actionPath) {
        repository.save(new NotificationEntity(recipientId, type, title, body, actionPath));
    }

    @Transactional(readOnly = true)
    public NotificationFeed feed(String recipientId) {
        var items = repository.findTop50ByRecipientIdOrderByCreatedAtDesc(recipientId).stream()
            .map(NotificationResponse::from).toList();
        return new NotificationFeed(items, repository.countByRecipientIdAndReadAtIsNull(recipientId));
    }

    @Transactional
    public NotificationResponse read(String recipientId, String id) {
        var item = repository.findByIdAndRecipientId(id, recipientId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        item.markRead();
        return NotificationResponse.from(repository.save(item));
    }

    @Transactional
    public void readAll(String recipientId) {
        List<NotificationEntity> unread = repository.findByRecipientIdAndReadAtIsNull(recipientId);
        unread.forEach(NotificationEntity::markRead);
        repository.saveAll(unread);
    }
}
