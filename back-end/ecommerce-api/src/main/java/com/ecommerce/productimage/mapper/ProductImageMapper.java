package com.ecommerce.productimage.mapper;

import com.ecommerce.productimage.dto.ProductImageDto;
import com.ecommerce.productimage.entity.ProductImage;
import org.springframework.stereotype.Component;

@Component
public class ProductImageMapper {

    public ProductImageDto toDto(ProductImage entity) {
        if (entity == null) {
            return null;
        }

        Long productId = entity.getProduct() != null ? entity.getProduct().getId() : null;
        String url = (productId != null && entity.getFileName() != null)
                ? "/api/public/images/products/" + productId + "/" + entity.getFileName()
                : null;

        return ProductImageDto.builder()
                .id(entity.getId())
                .productId(productId)
                .fileName(entity.getFileName())
                .url(url)
                .mainImage(entity.getMainImage())
                .displayOrder(entity.getDisplayOrder())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
