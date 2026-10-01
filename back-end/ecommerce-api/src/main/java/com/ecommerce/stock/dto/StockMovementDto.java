package com.ecommerce.stock.dto;

import com.ecommerce.stock.entity.StockMovementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementDto {
    private Long id;
    private Long productId;
    private String productName;
    private StockMovementType type;
    private Integer quantityChange;
    private Integer stockBefore;
    private Integer stockAfter;
    private Long orderId;
    private String orderReference;
    private String reason;
    private LocalDateTime createdAt;
}
