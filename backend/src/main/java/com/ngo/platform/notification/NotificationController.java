package com.ngo.platform.notification;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.notification.dto.NotificationResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/notifications")
@Tag(name = "Admin — Notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_NOTIFICATION')")
    @Operation(summary = "List the caller's notifications")
    public ResponseEntity<PageResponse<NotificationResponse>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(notificationService.list(principal.userId(), page, size));
    }

    @GetMapping("/recent")
    @PreAuthorize("hasAuthority('VIEW_NOTIFICATION')")
    @Operation(summary = "Most recent notifications and unread count")
    public ResponseEntity<Map<String, Object>> recent(@AuthenticationPrincipal UserPrincipal principal) {
        List<NotificationResponse> recent = notificationService.recent(principal.userId());
        return ResponseEntity.ok(Map.of(
                "unread", notificationService.unreadCount(principal.userId()),
                "items", recent));
    }

    @PostMapping("/{id}/read")
    @PreAuthorize("hasAuthority('VIEW_NOTIFICATION')")
    @Operation(summary = "Mark a notification as read")
    public ResponseEntity<ApiMessage> markRead(@PathVariable Long id,
                                               @AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markRead(id, principal.userId());
        return ResponseEntity.ok(ApiMessage.of("Marked as read"));
    }

    @PostMapping("/read-all")
    @PreAuthorize("hasAuthority('VIEW_NOTIFICATION')")
    @Operation(summary = "Mark all notifications as read")
    public ResponseEntity<ApiMessage> markAll(@AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markAllRead(principal.userId());
        return ResponseEntity.ok(ApiMessage.of("All notifications marked as read"));
    }
}
