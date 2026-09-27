package com.ecommerce.productimage.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductImagePublicDto {

    private Long id;
    private String url;
    private Boolean mainImage;
    private Integer displayOrder;
}
