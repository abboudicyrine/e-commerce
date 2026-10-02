package com.ecommerce.notification.mapper;

import com.ecommerce.notification.dto.NotificationDto;
import com.ecommerce.notification.entity.Notification;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {

    public NotificationDto toDto(Notification entity) {
        if (entity == null) {
            return null;
        }

        Long orderId = entity.getOrder() != null ? entity.getOrder().getId() : null;

        return NotificationDto.builder()
                .id(entity.getId())
                .type(entity.getType())
                .title(entity.getTitle())
                .message(entity.getMessage())
                .read(entity.isRead())
                .orderId(orderId)
                .orderReference(entity.getOrderReference())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
