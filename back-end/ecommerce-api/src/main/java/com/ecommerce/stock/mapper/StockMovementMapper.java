package com.ecommerce.stock.mapper;

import com.ecommerce.stock.dto.StockMovementDto;
import com.ecommerce.stock.entity.StockMovement;
import org.springframework.stereotype.Component;

@Component
public class StockMovementMapper {

    public StockMovementDto toDto(StockMovement movement) {
        if (movement == null) {
            return null;
        }

        return StockMovementDto.builder()
                .id(movement.getId())
                .productId(movement.getProduct() != null ? movement.getProduct().getId() : null)
                .productName(movement.getProduct() != null ? movement.getProduct().getName() : null)
                .type(movement.getType())
                .quantityChange(movement.getQuantityChange())
                .stockBefore(movement.getStockBefore())
                .stockAfter(movement.getStockAfter())
                .orderId(movement.getOrder() != null ? movement.getOrder().getId() : null)
                .orderReference(movement.getOrderReference())
                .reason(movement.getReason())
                .createdAt(movement.getCreatedAt())
                .build();
    }
}
