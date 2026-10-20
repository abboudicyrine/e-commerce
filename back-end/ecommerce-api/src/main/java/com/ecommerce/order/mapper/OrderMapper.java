package com.ecommerce.order.mapper;

import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemDto;
import com.ecommerce.order.dto.OrderItemTrackingDto;
import com.ecommerce.order.dto.OrderTrackingDto;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Component
public class OrderMapper {

    public OrderDto toDto(Order entity) {
        if (entity == null) {
            return null;
        }

        List<OrderItemDto> items = entity.getItems() != null
                ? entity.getItems().stream().map(this::toItemDto).toList()
                : Collections.emptyList();

        return OrderDto.builder()
                .id(entity.getId())
                .customerName(entity.getCustomerName())
                .customerPhone(entity.getCustomerPhone())
                .customerEmail(entity.getCustomerEmail())
                .deliveryAddress(entity.getDeliveryAddress())
                .notes(entity.getNotes())
                .status(entity.getStatus())
                .totalAmount(entity.getTotalAmount())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .confirmedAt(entity.getConfirmedAt())
                .deliveredAt(entity.getDeliveredAt())
                .items(items)
                .build();
    }

    public OrderItemDto toItemDto(OrderItem entity) {
        if (entity == null) {
            return null;
        }

        Long productId = entity.getProduct() != null ? entity.getProduct().getId() : null;

        return OrderItemDto.builder()
                .id(entity.getId())
                .productId(productId)
                .productName(entity.getProductName())
                .unitPrice(entity.getUnitPrice())
                .quantity(entity.getQuantity())
                .lineTotal(entity.getLineTotal())
                .build();
    }

    public OrderTrackingDto toTrackingDto(Order entity) {
        if (entity == null) {
            return null;
        }

        List<OrderItemTrackingDto> items = entity.getItems() != null
                ? entity.getItems().stream().map(this::toItemTrackingDto).toList()
                : Collections.emptyList();

        int year = entity.getCreatedAt() != null ? entity.getCreatedAt().getYear() : LocalDateTime.now().getYear();
        String reference = String.format("CMD-%d-%04d", year, entity.getId());

        return OrderTrackingDto.builder()
                .id(entity.getId())
                .reference(reference)
                .status(entity.getStatus())
                .totalAmount(entity.getTotalAmount())
                .createdAt(entity.getCreatedAt())
                .confirmedAt(entity.getConfirmedAt())
                .deliveredAt(entity.getDeliveredAt())
                .items(items)
                .build();
    }

    public OrderItemTrackingDto toItemTrackingDto(OrderItem entity) {
        if (entity == null) {
            return null;
        }

        Long productId = entity.getProduct() != null ? entity.getProduct().getId() : null;

        return OrderItemTrackingDto.builder()
                .id(entity.getId())
                .productId(productId)
                .productName(entity.getProductName())
                .unitPrice(entity.getUnitPrice())
                .quantity(entity.getQuantity())
                .lineTotal(entity.getLineTotal())
                .build();
    }
}

