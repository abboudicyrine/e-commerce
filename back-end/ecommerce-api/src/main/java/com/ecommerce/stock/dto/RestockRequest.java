package com.ecommerce.stock.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RestockRequest {

    @NotNull(message = "La quantité à réapprovisionner est obligatoire")
    @Min(value = 1, message = "La quantité ajoutée doit être strictement supérieure à 0")
    private Integer quantity;

    private String reason;
}
