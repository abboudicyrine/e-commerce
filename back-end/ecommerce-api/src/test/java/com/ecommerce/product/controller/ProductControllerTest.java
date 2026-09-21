package com.ecommerce.product.controller;

import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.product.dto.ProductDto;
import com.ecommerce.product.service.ProductService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ProductControllerTest {

    private MockMvc mockMvc;

    @Mock
    private ProductService productService;

    @InjectMocks
    private ProductController productController;

    private ObjectMapper objectMapper;
    private ProductDto sampleDto;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(productController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        sampleDto = ProductDto.builder()
                .id(1L)
                .name("Portefeuille Homme Classique")
                .slug("portefeuille-homme-classique")
                .description("Portefeuille élégant en cuir")
                .price(new BigDecimal("89.900"))
                .active(true)
                .stockQuantity(12)
                .categoryId(1L)
                .categoryName("Portefeuilles Homme")
                .build();
    }

    @Test
    @DisplayName("POST /api/admin/products should return 201 Created with ApiResponse")
    void shouldCreateProductAndReturn201() throws Exception {
        when(productService.create(any(ProductDto.class))).thenReturn(sampleDto);

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sampleDto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Product created successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.name").value("Portefeuille Homme Classique"))
                .andExpect(jsonPath("$.data.slug").value("portefeuille-homme-classique"))
                .andExpect(jsonPath("$.data.categoryId").value(1))
                .andExpect(jsonPath("$.data.categoryName").value("Portefeuilles Homme"))
                .andExpect(jsonPath("$.data.stockQuantity").value(12));
    }

    @Test
    @DisplayName("GET /api/admin/products should return 200 OK with list of products")
    void shouldReturnAllProducts() throws Exception {
        when(productService.findAll()).thenReturn(List.of(sampleDto));

        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data[0].name").value("Portefeuille Homme Classique"));
    }

    @Test
    @DisplayName("GET /api/admin/products/{id} should return 200 OK when found")
    void shouldReturnProductById() throws Exception {
        when(productService.findById(1L)).thenReturn(sampleDto);

        mockMvc.perform(get("/api/admin/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.name").value("Portefeuille Homme Classique"))
                .andExpect(jsonPath("$.data.stockQuantity").value(12));
    }

    @Test
    @DisplayName("GET /api/admin/products/{id} should return 404 Not Found when non-existent")
    void shouldReturn404WhenProductNotFound() throws Exception {
        when(productService.findById(99L)).thenThrow(new ResourceNotFoundException("Product", "id", 99L));

        mockMvc.perform(get("/api/admin/products/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Product not found with id: '99'"));
    }

    @Test
    @DisplayName("PUT /api/admin/products/{id} should return 200 OK with updated product")
    void shouldUpdateProductAndReturn200() throws Exception {
        ProductDto updateDto = ProductDto.builder()
                .name("Portefeuille Homme Luxe")
                .price(new BigDecimal("110.000"))
                .categoryId(1L)
                .stockQuantity(30)
                .build();

        ProductDto updatedDto = ProductDto.builder()
                .id(1L)
                .name("Portefeuille Homme Luxe")
                .slug("portefeuille-homme-luxe")
                .price(new BigDecimal("110.000"))
                .categoryId(1L)
                .categoryName("Portefeuilles Homme")
                .stockQuantity(30)
                .active(true)
                .build();

        when(productService.update(eq(1L), any(ProductDto.class))).thenReturn(updatedDto);

        mockMvc.perform(put("/api/admin/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Product updated successfully"))
                .andExpect(jsonPath("$.data.name").value("Portefeuille Homme Luxe"))
                .andExpect(jsonPath("$.data.slug").value("portefeuille-homme-luxe"))
                .andExpect(jsonPath("$.data.stockQuantity").value(30));
    }

    @Test
    @DisplayName("DELETE /api/admin/products/{id} should return 200 OK with success message")
    void shouldDeleteProductAndReturn200() throws Exception {
        doNothing().when(productService).delete(1L);

        mockMvc.perform(delete("/api/admin/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Product deleted successfully"));
    }

    @Test
    @DisplayName("POST /api/admin/products with blank name should return 400 Bad Request")
    void shouldReturn400WhenNameIsBlank() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("")
                .price(new BigDecimal("50.000"))
                .categoryId(1L)
                .build();

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    @DisplayName("POST /api/admin/products with null price should return 400 Bad Request")
    void shouldReturn400WhenPriceIsNull() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("Produit Sans Prix")
                .price(null)
                .categoryId(1L)
                .build();

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    @DisplayName("POST /api/admin/products with negative price should return 400 Bad Request")
    void shouldReturn400WhenPriceIsNegative() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("Produit Prix Negatif")
                .price(new BigDecimal("-10.000"))
                .categoryId(1L)
                .build();

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    @DisplayName("POST /api/admin/products with null categoryId should return 400 Bad Request")
    void shouldReturn400WhenCategoryIdIsNull() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("Produit Sans Categorie")
                .price(new BigDecimal("50.000"))
                .categoryId(null)
                .build();

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.categoryId").exists());
    }

    @Test
    @DisplayName("POST /api/admin/products with negative stockQuantity should return 400 Bad Request")
    void shouldReturn400WhenStockQuantityIsNegativeOnCreate() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("Produit Stock Negatif")
                .price(new BigDecimal("50.000"))
                .categoryId(1L)
                .stockQuantity(-5)
                .build();

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.stockQuantity").exists());
    }

    @Test
    @DisplayName("PUT /api/admin/products/{id} with negative stockQuantity should return 400 Bad Request")
    void shouldReturn400WhenStockQuantityIsNegativeOnUpdate() throws Exception {
        ProductDto invalidDto = ProductDto.builder()
                .name("Produit Stock Negatif")
                .price(new BigDecimal("50.000"))
                .categoryId(1L)
                .stockQuantity(-1)
                .build();

        mockMvc.perform(put("/api/admin/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.stockQuantity").exists());
    }
}
