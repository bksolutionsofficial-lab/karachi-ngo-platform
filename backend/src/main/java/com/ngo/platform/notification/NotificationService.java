package com.ngo.platform.notification;

import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.notification.dto.NotificationResponse;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * In-app notifications for staff. Delivery targets users who hold a permission rather than a
 * hardcoded role, so custom roles receive the same operational alerts.
 */
@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void notifyPermissionHolders(String permission, String title, String message, String link) {
        List<User> recipients = userRepository.findAll().stream()
                .filter(user -> !user.isDeleted() && user.getStatus().name().equals("ACTIVE"))
                .filter(user -> user.permissionCodes().contains(permission)
                        || user.permissionCodes().contains("VIEW_NOTIFICATION"))
                .filter(user -> user.permissionCodes().contains(permission))
                .toList();
        for (User user : recipients) {
            repository.save(new Notification(user.getId(), title, message, link));
        }
    }

    @Transactional
    public void notifyUser(Long userId, String title, String message, String link) {
        repository.save(new Notification(userId, title, message, link));
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(Long userId, int page, int size) {
        return PageResponse.of(repository.findByUserIdOrderByCreatedAtDesc(userId,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))),
                NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> recent(Long userId) {
        return repository.findTop10ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(NotificationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return repository.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public void markRead(Long id, Long userId) {
        repository.findById(id)
                .filter(notification -> notification.getUserId().equals(userId))
                .ifPresent(notification -> {
                    notification.markRead();
                    repository.save(notification);
                });
    }

    @Transactional
    public void markAllRead(Long userId) {
        repository.findTop10ByUserIdOrderByCreatedAtDesc(userId).forEach(notification -> {
            if (notification.getReadAt() == null) {
                notification.markRead();
                repository.save(notification);
            }
        });
    }
}
