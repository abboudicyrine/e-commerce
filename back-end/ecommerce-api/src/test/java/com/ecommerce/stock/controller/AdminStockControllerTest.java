package com.ecommerce.stock.controller;

import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.stock.dto.RestockRequest;
import com.ecommerce.stock.dto.StockAdjustmentRequest;
import com.ecommerce.stock.dto.StockMovementDto;
import com.ecommerce.stock.dto.StockProductDto;
import com.ecommerce.stock.entity.StockMovementType;
import com.ecommerce.stock.service.StockService;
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
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AdminStockControllerTest {

    private MockMvc mockMvc;

    @Mock
    private StockService stockService;

    @InjectMocks
    private AdminStockController adminStockController;

    private ObjectMapper objectMapper;
    private StockProductDto sampleProductDto;
    private StockMovementDto sampleMovementDto;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(adminStockController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        sampleProductDto = StockProductDto.builder()
                .id(1L)
                .name("Portefeuille Homme")
                .slug("portefeuille-homme")
                .price(new BigDecimal("59.000"))
                .stockQuantity(10)
                .active(true)
                .categoryId(2L)
                .categoryName("Petite Maroquinerie")
                .mainImageUrl("/api/public/images/products/1/main.jpg")
                .build();

        sampleMovementDto = StockMovementDto.builder()
                .id(100L)
                .productId(1L)
                .productName("Portefeuille Homme")
                .type(StockMovementType.IN)
                .quantityChange(5)
                .stockBefore(10)
                .stockAfter(15)
                .reason("Réassort")
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    @DisplayName("GET /api/admin/stock - Success")
    void shouldReturnStockProducts() throws Exception {
        when(stockService.getStockProducts()).thenReturn(List.of(sampleProductDto));

        mockMvc.perform(get("/api/admin/stock"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].id").value(1))
                .andExpect(jsonPath("$.data[0].name").value("Portefeuille Homme"))
                .andExpect(jsonPath("$.data[0].stockQuantity").value(10));
    }

    @Test
    @DisplayName("GET /api/admin/stock/{id} - Success")
    void shouldReturnStockProductById() throws Exception {
        when(stockService.getStockProductById(1L)).thenReturn(sampleProductDto);

        mockMvc.perform(get("/api/admin/stock/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.stockQuantity").value(10));
    }

    @Test
    @DisplayName("GET /api/admin/stock/{id}/movements - Success")
    void shouldReturnProductMovements() throws Exception {
        when(stockService.getProductMovements(1L)).thenReturn(List.of(sampleMovementDto));

        mockMvc.perform(get("/api/admin/stock/1/movements"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].id").value(100))
                .andExpect(jsonPath("$.data[0].type").value("IN"))
                .andExpect(jsonPath("$.data[0].quantityChange").value(5))
                .andExpect(jsonPath("$.data[0].stockAfter").value(15));
    }

    @Test
    @DisplayName("POST /api/admin/stock/{id}/restock - Success")
    void shouldRestockProduct() throws Exception {
        RestockRequest request = RestockRequest.builder()
                .quantity(5)
                .reason("Réception arrivage")
                .build();

        when(stockService.restock(eq(1L), any(RestockRequest.class))).thenReturn(sampleMovementDto);

        mockMvc.perform(post("/api/admin/stock/1/restock")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.quantityChange").value(5))
                .andExpect(jsonPath("$.data.stockAfter").value(15));
    }

    @Test
    @DisplayName("POST /api/admin/stock/{id}/adjust - Success")
    void shouldAdjustStock() throws Exception {
        StockAdjustmentRequest request = StockAdjustmentRequest.builder()
                .newStock(8)
                .reason("Inventaire physique")
                .build();

        StockMovementDto adjustDto = StockMovementDto.builder()
                .id(102L)
                .productId(1L)
                .type(StockMovementType.ADJUSTMENT)
                .quantityChange(-2)
                .stockBefore(10)
                .stockAfter(8)
                .reason("Inventaire physique")
                .build();

        when(stockService.adjust(eq(1L), any(StockAdjustmentRequest.class))).thenReturn(adjustDto);

        mockMvc.perform(post("/api/admin/stock/1/adjust")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.type").value("ADJUSTMENT"))
                .andExpect(jsonPath("$.data.quantityChange").value(-2))
                .andExpect(jsonPath("$.data.stockAfter").value(8));
    }
}
