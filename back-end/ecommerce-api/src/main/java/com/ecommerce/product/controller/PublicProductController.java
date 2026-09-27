package com.ecommerce.product.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.product.dto.ProductCatalogDto;
import com.ecommerce.product.service.ProductService;
import com.ecommerce.productimage.dto.ProductImagePublicDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public/products")
@RequiredArgsConstructor
public class PublicProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductCatalogDto>>> findCatalog(
            @RequestParam(required = false) Long categoryId
    ) {
        List<ProductCatalogDto> catalog = productService.findPublicCatalog(categoryId);
        return ResponseEntity.ok(ApiResponse.success(catalog));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<ApiResponse<ProductCatalogDto>> findBySlug(@PathVariable String slug) {
        ProductCatalogDto product = productService.findPublicBySlug(slug);
        return ResponseEntity.ok(ApiResponse.success(product));
    }

    @GetMapping("/{productId}/images")
    public ResponseEntity<ApiResponse<List<ProductImagePublicDto>>> findImages(@PathVariable Long productId) {
        List<ProductImagePublicDto> images = productService.findPublicImages(productId);
        return ResponseEntity.ok(ApiResponse.success(images));
    }
}
