package com.ecommerce.product.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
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
public class ProductDto {

    private Long id;

    @NotBlank(message = "Product name is required")
    @Size(max = 150, message = "Product name must not exceed 150 characters")
    private String name;

    private String slug;

    private String description;

    @NotNull(message = "Product price is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "Product price must be greater than or equal to 0")
    private BigDecimal price;

    @Builder.Default
    private Boolean active = true;

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    private String categoryName;

    @PositiveOrZero(message = "Stock quantity must be greater than or equal to 0")
    private Integer stockQuantity;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
