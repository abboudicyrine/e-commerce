package com.ecommerce.notification.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.notification.dto.NotificationDto;
import com.ecommerce.notification.entity.Notification;
import com.ecommerce.notification.entity.NotificationType;
import com.ecommerce.notification.mapper.NotificationMapper;
import com.ecommerce.notification.repository.NotificationRepository;
import com.ecommerce.order.entity.Order;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;

    @Transactional
    public NotificationDto createNewOrderNotification(Order order) {
        if (order == null) {
            throw new BusinessException("Order cannot be null");
        }

        int year = order.getCreatedAt() != null ? order.getCreatedAt().getYear() : LocalDateTime.now().getYear();
        String orderReference = String.format("CMD-%d-%04d", year, order.getId());

        Notification notification = Notification.builder()
                .type(NotificationType.NEW_ORDER)
                .title("Nouvelle commande")
                .message(String.format("Une nouvelle commande %s a été reçue.", orderReference))
                .read(false)
                .order(order)
                .orderReference(orderReference)
                .build();

        Notification saved = notificationRepository.save(notification);
        return notificationMapper.toDto(saved);
    }

    public List<NotificationDto> findAll() {
        return notificationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(notificationMapper::toDto)
                .toList();
    }

    public long countUnread() {
        return notificationRepository.countByReadFalse();
    }

    @Transactional
    public NotificationDto markAsRead(Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", id));

        if (!notification.isRead()) {
            notification.setRead(true);
            notification = notificationRepository.save(notification);
        }

        return notificationMapper.toDto(notification);
    }

    @Transactional
    public void markAllAsRead() {
        notificationRepository.markAllAsRead();
    }
}
