package com.ecommerce.sales.dto;

import com.ecommerce.order.entity.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaleDto {

    private Long id;
    private String reference;
    private String customerName;
    private String customerPhone;
    private LocalDateTime confirmedAt;
    private LocalDateTime createdAt;
    private Integer totalQuantity;
    private BigDecimal total;
    private OrderStatus status;
}
