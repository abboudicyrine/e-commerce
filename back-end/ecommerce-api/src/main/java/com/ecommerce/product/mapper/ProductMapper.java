package com.ecommerce.product.mapper;

import com.ecommerce.product.dto.ProductDto;
import com.ecommerce.product.entity.Product;
import org.springframework.stereotype.Component;

@Component
public class ProductMapper {

    public Product toEntity(ProductDto dto) {
        if (dto == null) {
            return null;
        }

        return Product.builder()
                .name(dto.getName() != null ? dto.getName().trim() : null)
                .description(dto.getDescription() != null ? dto.getDescription().trim() : null)
                .price(dto.getPrice())
                .active(dto.getActive() != null ? dto.getActive() : true)
                .stockQuantity(dto.getStockQuantity() != null ? dto.getStockQuantity() : 0)
                .build();
    }

    public ProductDto toDto(Product entity) {
        if (entity == null) {
            return null;
        }

        Long categoryId = entity.getCategory() != null ? entity.getCategory().getId() : null;
        String categoryName = entity.getCategory() != null ? entity.getCategory().getName() : null;

        return ProductDto.builder()
                .id(entity.getId())
                .name(entity.getName())
                .slug(entity.getSlug())
                .description(entity.getDescription())
                .price(entity.getPrice())
                .stockQuantity(entity.getStockQuantity() != null ? entity.getStockQuantity() : 0)
                .active(entity.getActive())
                .categoryId(categoryId)
                .categoryName(categoryName)
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }

    public void updateEntityFromDto(ProductDto dto, Product entity) {
        if (dto == null || entity == null) {
            return;
        }

        if (dto.getName() != null) {
            entity.setName(dto.getName().trim());
        }

        entity.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);

        if (dto.getPrice() != null) {
            entity.setPrice(dto.getPrice());
        }

        if (dto.getActive() != null) {
            entity.setActive(dto.getActive());
        }

        if (dto.getStockQuantity() != null) {
            entity.setStockQuantity(dto.getStockQuantity());
        }
    }
}
