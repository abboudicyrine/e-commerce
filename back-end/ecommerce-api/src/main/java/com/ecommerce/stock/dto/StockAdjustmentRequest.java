package com.ecommerce.stock.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockAdjustmentRequest {

    @NotNull(message = "Le nouveau stock est obligatoire")
    @Min(value = 0, message = "Le nouveau stock doit être supérieur ou égal à 0")
    private Integer newStock;

    @NotBlank(message = "Le motif d'ajustement est obligatoire")
    private String reason;
}
