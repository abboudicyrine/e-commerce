package com.ecommerce.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalesStatsDto {

    private BigDecimal revenue;
    private long salesCount;
    private long itemsSold;
    private BigDecimal averageOrderValue;
}
