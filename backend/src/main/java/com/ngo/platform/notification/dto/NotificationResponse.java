package com.ngo.platform.notification.dto;

import com.ngo.platform.notification.Notification;
import java.time.Instant;

public record NotificationResponse(
        Long id,
        String title,
        String message,
        String link,
        String category,
        boolean read,
        Instant readAt,
        Instant createdAt) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(notification.getId(), notification.getTitle(),
                notification.getMessage(), notification.getLink(), notification.getCategory(),
                notification.getReadAt() != null, notification.getReadAt(), notification.getCreatedAt());
    }
}
