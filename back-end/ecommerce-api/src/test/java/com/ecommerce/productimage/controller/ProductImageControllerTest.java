package com.ecommerce.productimage.controller;

import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.productimage.dto.ProductImageDto;
import com.ecommerce.productimage.service.ProductImageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class ProductImageControllerTest {

    private MockMvc mockMvc;

    @Mock
    private ProductImageService productImageService;

    @InjectMocks
    private ProductImageController productImageController;

    private ProductImageDto sampleDto;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(productImageController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        sampleDto = ProductImageDto.builder()
                .id(1L)
                .productId(15L)
                .fileName("550e8400-front.jpg")
                .url("/api/public/images/products/15/550e8400-front.jpg")
                .mainImage(true)
                .displayOrder(1)
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    @DisplayName("POST /api/admin/products/{productId}/images should return 201 Created with ApiResponse")
    void shouldUploadImageAndReturn201() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "wallet.jpg",
                "image/jpeg",
                "binary-image".getBytes()
        );

        when(productImageService.upload(eq(15L), any())).thenReturn(sampleDto);

        mockMvc.perform(multipart("/api/admin/products/15/images").file(file))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Image uploaded successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.productId").value(15))
                .andExpect(jsonPath("$.data.fileName").value("550e8400-front.jpg"))
                .andExpect(jsonPath("$.data.url").value("/api/public/images/products/15/550e8400-front.jpg"))
                .andExpect(jsonPath("$.data.mainImage").value(true));
    }

    @Test
    @DisplayName("GET /api/admin/products/{productId}/images should return 200 OK with list")
    void shouldReturnAllProductImages() throws Exception {
        when(productImageService.findByProduct(15L)).thenReturn(List.of(sampleDto));

        mockMvc.perform(get("/api/admin/products/15/images"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data[0].fileName").value("550e8400-front.jpg"));
    }

    @Test
    @DisplayName("PUT /api/admin/products/{productId}/images/{imageId}/main should return 200 OK")
    void shouldSetMainImageAndReturn200() throws Exception {
        when(productImageService.setMainImage(15L, 1L)).thenReturn(sampleDto);

        mockMvc.perform(put("/api/admin/products/15/images/1/main"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Main image updated successfully"))
                .andExpect(jsonPath("$.data.mainImage").value(true));
    }

    @Test
    @DisplayName("DELETE /api/admin/products/{productId}/images/{imageId} should return 200 OK")
    void shouldDeleteImageAndReturn200() throws Exception {
        doNothing().when(productImageService).delete(15L, 1L);

        mockMvc.perform(delete("/api/admin/products/15/images/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Image deleted successfully"));
    }

    @Test
    @DisplayName("GET /api/public/images/products/{productId}/{fileName} should serve image with correct Content-Type")
    void shouldServePublicImageSuccessfully() throws Exception {
        Resource imageResource = new ByteArrayResource("fake-image-bytes".getBytes());
        when(productImageService.loadFile(15L, "550e8400-front.jpg")).thenReturn(imageResource);
        when(productImageService.getContentType("550e8400-front.jpg")).thenReturn("image/jpeg");

        mockMvc.perform(get("/api/public/images/products/15/550e8400-front.jpg"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("Content-Disposition", "inline; filename=\"550e8400-front.jpg\""))
                .andExpect(content().bytes("fake-image-bytes".getBytes()));
    }

    @Test
    @DisplayName("GET /api/public/images/products/{productId}/{fileName} should return 404 when file does not exist")
    void shouldReturn404WhenPublicImageNotFound() throws Exception {
        when(productImageService.loadFile(15L, "missing.jpg"))
                .thenThrow(new ResourceNotFoundException("Image file not found"));

        mockMvc.perform(get("/api/public/images/products/15/missing.jpg"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Image file not found"));
    }

    @Test
    @DisplayName("PUT /api/admin/products/{productId}/images/{imageId}/move-up should return 200 OK")
    void shouldMoveUpImageAndReturn200() throws Exception {
        when(productImageService.moveUp(15L, 1L)).thenReturn(List.of(sampleDto));

        mockMvc.perform(put("/api/admin/products/15/images/1/move-up"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Image order updated successfully"))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    @DisplayName("PUT /api/admin/products/{productId}/images/{imageId}/move-down should return 200 OK")
    void shouldMoveDownImageAndReturn200() throws Exception {
        when(productImageService.moveDown(15L, 1L)).thenReturn(List.of(sampleDto));

        mockMvc.perform(put("/api/admin/products/15/images/1/move-down"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Image order updated successfully"))
                .andExpect(jsonPath("$.data").isArray());
    }
}
