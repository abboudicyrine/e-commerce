package com.ecommerce.notification.dto;

import com.ecommerce.notification.entity.NotificationType;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationDto {

    private Long id;
    private NotificationType type;
    private String title;
    private String message;

    @JsonProperty("read")
    private boolean read;

    private Long orderId;
    private String orderReference;
    private LocalDateTime createdAt;
}
