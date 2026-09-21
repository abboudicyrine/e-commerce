package com.ecommerce.order.controller;

import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemDto;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.service.OrderService;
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
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class PublicOrderControllerTest {

    private MockMvc mockMvc;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private PublicOrderController publicOrderController;

    private ObjectMapper objectMapper;
    private OrderDto sampleOrderDto;
    private CreateOrderRequest validRequest;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(publicOrderController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        validRequest = CreateOrderRequest.builder()
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .customerEmail("ahmed@example.com")
                .deliveryAddress("Tunis")
                .notes("Appeler avant livraison")
                .items(List.of(
                        OrderItemRequest.builder().productId(1L).quantity(2).build()
                ))
                .build();

        sampleOrderDto = OrderDto.builder()
                .id(1L)
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .customerEmail("ahmed@example.com")
                .deliveryAddress("Tunis")
                .notes("Appeler avant livraison")
                .status(OrderStatus.PENDING)
                .totalAmount(new BigDecimal("99.800"))
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .items(List.of(
                        OrderItemDto.builder()
                                .id(10L)
                                .productId(1L)
                                .productName("Portefeuille Homme Noir")
                                .unitPrice(new BigDecimal("49.900"))
                                .quantity(2)
                                .lineTotal(new BigDecimal("99.800"))
                                .build()
                ))
                .build();
    }

    @Test
    @DisplayName("POST /api/public/orders with valid payload should return 201 Created")
    void shouldCreateOrderAndReturn201() throws Exception {
        when(orderService.createOrder(any(CreateOrderRequest.class))).thenReturn(sampleOrderDto);

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Order created successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.customerName").value("Ahmed Gdoura"))
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.totalAmount").value(99.8))
                .andExpect(jsonPath("$.data.items").isArray())
                .andExpect(jsonPath("$.data.items[0].productName").value("Portefeuille Homme Noir"));
    }

    @Test
    @DisplayName("POST /api/public/orders with blank customerName should return 400 Bad Request")
    void shouldReturn400WhenCustomerNameIsBlank() throws Exception {
        validRequest.setCustomerName("");

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.customerName").exists());
    }

    @Test
    @DisplayName("POST /api/public/orders with blank customerPhone should return 400 Bad Request")
    void shouldReturn400WhenCustomerPhoneIsBlank() throws Exception {
        validRequest.setCustomerPhone("  ");

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.customerPhone").exists());
    }

    @Test
    @DisplayName("POST /api/public/orders with invalid email format should return 400 Bad Request")
    void shouldReturn400WhenEmailIsInvalid() throws Exception {
        validRequest.setCustomerEmail("not-an-email");

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.customerEmail").exists());
    }

    @Test
    @DisplayName("POST /api/public/orders with blank deliveryAddress should return 400 Bad Request")
    void shouldReturn400WhenDeliveryAddressIsBlank() throws Exception {
        validRequest.setDeliveryAddress("");

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.deliveryAddress").exists());
    }

    @Test
    @DisplayName("POST /api/public/orders with empty items should return 400 Bad Request")
    void shouldReturn400WhenItemsIsEmpty() throws Exception {
        validRequest.setItems(Collections.emptyList());

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.items").exists());
    }

    @Test
    @DisplayName("POST /api/public/orders with negative item quantity should return 400 Bad Request")
    void shouldReturn400WhenQuantityIsNegative() throws Exception {
        validRequest.setItems(List.of(
                OrderItemRequest.builder().productId(1L).quantity(-1).build()
        ));

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors['items[0].quantity']").exists());
    }
}
