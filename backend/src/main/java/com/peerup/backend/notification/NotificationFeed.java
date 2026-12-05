package com.peerup.backend.notification;

import java.util.List;

public record NotificationFeed(List<NotificationResponse> items, long unreadCount) {}
