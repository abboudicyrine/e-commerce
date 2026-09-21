package com.ecommerce.productimage.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductImageDto {

    private Long id;
    private Long productId;
    private String fileName;
    private String url;
    private Boolean mainImage;
    private Integer displayOrder;
    private LocalDateTime createdAt;
}
