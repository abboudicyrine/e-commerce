package com.ecommerce.productimage.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.productimage.dto.ProductImageDto;
import com.ecommerce.productimage.service.ProductImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService productImageService;

    @PostMapping(value = "/api/admin/products/{productId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ProductImageDto>> upload(
            @PathVariable Long productId,
            @RequestParam("file") MultipartFile file
    ) {
        ProductImageDto dto = productImageService.upload(productId, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Image uploaded successfully", dto));
    }

    @GetMapping("/api/admin/products/{productId}/images")
    public ResponseEntity<ApiResponse<List<ProductImageDto>>> findByProduct(@PathVariable Long productId) {
        List<ProductImageDto> images = productImageService.findByProduct(productId);
        return ResponseEntity.ok(ApiResponse.success(images));
    }

    @PutMapping("/api/admin/products/{productId}/images/{imageId}/main")
    public ResponseEntity<ApiResponse<ProductImageDto>> setMainImage(
            @PathVariable Long productId,
            @PathVariable Long imageId
    ) {
        ProductImageDto dto = productImageService.setMainImage(productId, imageId);
        return ResponseEntity.ok(ApiResponse.success("Main image updated successfully", dto));
    }

    @DeleteMapping("/api/admin/products/{productId}/images/{imageId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long productId,
            @PathVariable Long imageId
    ) {
        productImageService.delete(productId, imageId);
        return ResponseEntity.ok(ApiResponse.successMessage("Image deleted successfully"));
    }

    @PutMapping("/api/admin/products/{productId}/images/{imageId}/move-up")
    public ResponseEntity<ApiResponse<List<ProductImageDto>>> moveUp(
            @PathVariable Long productId,
            @PathVariable Long imageId
    ) {
        List<ProductImageDto> images = productImageService.moveUp(productId, imageId);
        return ResponseEntity.ok(ApiResponse.success("Image order updated successfully", images));
    }

    @PutMapping("/api/admin/products/{productId}/images/{imageId}/move-down")
    public ResponseEntity<ApiResponse<List<ProductImageDto>>> moveDown(
            @PathVariable Long productId,
            @PathVariable Long imageId
    ) {
        List<ProductImageDto> images = productImageService.moveDown(productId, imageId);
        return ResponseEntity.ok(ApiResponse.success("Image order updated successfully", images));
    }

    @GetMapping("/api/public/images/products/{productId}/{fileName}")
    public ResponseEntity<Resource> serveImage(
            @PathVariable Long productId,
            @PathVariable String fileName
    ) {
        Resource resource = productImageService.loadFile(productId, fileName);
        String contentType = productImageService.getContentType(fileName);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .body(resource);
    }
}
