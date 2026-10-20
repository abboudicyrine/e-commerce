package com.ecommerce.order.controller;

import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemDto;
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
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AdminOrderControllerTest {

    private MockMvc mockMvc;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private AdminOrderController adminOrderController;

    private ObjectMapper objectMapper;
    private OrderDto sampleOrderDto;
    private OrderDto confirmedOrderDto;
    private OrderDto cancelledOrderDto;
    private OrderDto deliveredOrderDto;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(adminOrderController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        sampleOrderDto = OrderDto.builder()
                .id(1L)
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .customerEmail("ahmed@example.com")
                .deliveryAddress("Tunis")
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

        confirmedOrderDto = OrderDto.builder()
                .id(1L)
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .deliveryAddress("Tunis")
                .status(OrderStatus.CONFIRMED)
                .totalAmount(new BigDecimal("99.800"))
                .build();

        cancelledOrderDto = OrderDto.builder()
                .id(1L)
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .deliveryAddress("Tunis")
                .status(OrderStatus.CANCELLED)
                .totalAmount(new BigDecimal("99.800"))
                .build();

        deliveredOrderDto = OrderDto.builder()
                .id(1L)
                .customerName("Ahmed Gdoura")
                .customerPhone("22123456")
                .deliveryAddress("Tunis")
                .status(OrderStatus.DELIVERED)
                .totalAmount(new BigDecimal("99.800"))
                .deliveredAt(LocalDateTime.now())
                .build();
    }

    @Test
    @DisplayName("GET /api/admin/orders should return 200 OK with list of orders")
    void shouldReturnAllOrders() throws Exception {
        when(orderService.findAll()).thenReturn(List.of(sampleOrderDto));

        mockMvc.perform(get("/api/admin/orders"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data[0].id").value(1))
                .andExpect(jsonPath("$.data[0].customerName").value("Ahmed Gdoura"));
    }

    @Test
    @DisplayName("GET /api/admin/orders/{id} should return 200 OK when order found")
    void shouldReturnOrderById() throws Exception {
        when(orderService.findById(1L)).thenReturn(sampleOrderDto);

        mockMvc.perform(get("/api/admin/orders/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.status").value("PENDING"));
    }

    @Test
    @DisplayName("GET /api/admin/orders/{id} should return 404 Not Found when non-existent")
    void shouldReturn404WhenOrderNotFound() throws Exception {
        when(orderService.findById(99L)).thenThrow(new ResourceNotFoundException("Order", "id", 99L));

        mockMvc.perform(get("/api/admin/orders/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Order not found with id: '99'"));
    }

    @Test
    @DisplayName("PUT /api/admin/orders/{id}/confirm should return 200 OK with confirmed order")
    void shouldConfirmOrderAndReturn200() throws Exception {
        when(orderService.confirm(1L)).thenReturn(confirmedOrderDto);

        mockMvc.perform(put("/api/admin/orders/1/confirm"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Order confirmed successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"));
    }

    @Test
    @DisplayName("PUT /api/admin/orders/{id}/cancel should return 200 OK with cancelled order")
    void shouldCancelOrderAndReturn200() throws Exception {
        when(orderService.cancel(1L)).thenReturn(cancelledOrderDto);

        mockMvc.perform(put("/api/admin/orders/1/cancel"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Order cancelled successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));
    }

    @Test
    @DisplayName("POST /api/admin/orders/{id}/deliver should return 200 OK with delivered order")
    void shouldDeliverOrderWithPostAndReturn200() throws Exception {
        when(orderService.deliver(1L)).thenReturn(deliveredOrderDto);

        mockMvc.perform(post("/api/admin/orders/1/deliver"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Order delivered successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.status").value("DELIVERED"));
    }

    @Test
    @DisplayName("PUT /api/admin/orders/{id}/deliver should return 200 OK with delivered order")
    void shouldDeliverOrderWithPutAndReturn200() throws Exception {
        when(orderService.deliver(1L)).thenReturn(deliveredOrderDto);

        mockMvc.perform(put("/api/admin/orders/1/deliver"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Order delivered successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.status").value("DELIVERED"));
    }
}
