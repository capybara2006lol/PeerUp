package com.peerup.backend.notification;

import com.peerup.backend.auth.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) { this.notifications = notifications; }

    @GetMapping
    public NotificationFeed feed(@AuthenticationPrincipal CurrentUser user) {
        return notifications.feed(user.id());
    }

    @PostMapping("/{id}/read")
    public NotificationResponse read(@AuthenticationPrincipal CurrentUser user, @PathVariable String id) {
        return notifications.read(user.id(), id);
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> readAll(@AuthenticationPrincipal CurrentUser user) {
        notifications.readAll(user.id());
        return ResponseEntity.noContent().build();
    }
}
