package com.peerup.backend.notification;

import java.time.Instant;

public record NotificationResponse(String id, String type, String title, String body,
        String actionPath, Instant createdAt, Instant readAt) {
    public static NotificationResponse from(NotificationEntity item) {
        return new NotificationResponse(item.getId(), item.getType(), item.getTitle(), item.getBody(),
            item.getActionPath(), item.getCreatedAt(), item.getReadAt());
    }
}
