package com.ecommerce.order;

import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.dto.OrderTrackingDto;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.service.OrderService;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class OrderTrackingIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private Category testCategory;
    private Product testProduct;
    private final List<Long> createdOrderIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        testCategory = categoryRepository.save(Category.builder()
                .name("Catégorie Tracking Test")
                .slug("categorie-tracking-test-" + System.currentTimeMillis())
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Sac Cuir Maison M")
                .slug("sac-cuir-maison-m-" + System.currentTimeMillis())
                .price(new BigDecimal("81.500"))
                .stockQuantity(15)
                .active(true)
                .category(testCategory)
                .build());
    }

    @AfterEach
    void tearDown() {
        for (Long orderId : createdOrderIds) {
            orderRepository.deleteById(orderId);
        }
        createdOrderIds.clear();

        if (testProduct != null && testProduct.getId() != null) {
            productRepository.deleteById(testProduct.getId());
        }
        if (testCategory != null && testCategory.getId() != null) {
            categoryRepository.deleteById(testCategory.getId());
        }
    }

    @Test
    @DisplayName("Tracking: Phone without orders returns empty list")
    void testTrackingPhoneWithoutOrdersReturnsEmptyList() throws Exception {
        mockMvc.perform(get("/api/public/orders/tracking")
                        .param("phone", "99999999")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(0)));
    }

    @Test
    @DisplayName("Tracking: Phone with 1 order returns 1 order with correct items and total")
    void testTrackingSingleOrder() throws Exception {
        String testPhone = "20111111";

        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Cyrine Abboudi")
                .customerPhone(testPhone)
                .customerEmail("cyrine@example.com")
                .deliveryAddress("10 Rue Habib Bourguiba, Tunis")
                .notes("Code porte: 1234")
                .items(List.of(
                        OrderItemRequest.builder()
                                .productId(testProduct.getId())
                                .quantity(2)
                                .build()
                ))
                .build();

        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());

        mockMvc.perform(get("/api/public/orders/tracking")
                        .param("phone", testPhone)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(created.getId()))
                .andExpect(jsonPath("$.data[0].reference").value(matchesPattern("^CMD-\\d{4}-\\d{4}$")))
                .andExpect(jsonPath("$.data[0].status").value("PENDING"))
                .andExpect(jsonPath("$.data[0].totalAmount").value(163.000))
                .andExpect(jsonPath("$.data[0].items", hasSize(1)))
                .andExpect(jsonPath("$.data[0].items[0].productName").value("Sac Cuir Maison M"))
                .andExpect(jsonPath("$.data[0].items[0].quantity").value(2))
                .andExpect(jsonPath("$.data[0].items[0].unitPrice").value(81.500))
                .andExpect(jsonPath("$.data[0].items[0].lineTotal").value(163.000))
                // Confirm confidentiality: sensitive fields are absent
                .andExpect(jsonPath("$.data[0].customerEmail").doesNotExist())
                .andExpect(jsonPath("$.data[0].deliveryAddress").doesNotExist())
                .andExpect(jsonPath("$.data[0].notes").doesNotExist());
    }

    @Test
    @DisplayName("Tracking: Multiple orders sorted most recent first with mixed statuses (PENDING, CONFIRMED, CANCELLED)")
    void testTrackingMultipleOrdersSortedDesc() throws Exception {
        String testPhone = "20222222";

        // Create Order C (oldest)
        CreateOrderRequest reqC = CreateOrderRequest.builder()
                .customerName("Client Multiple")
                .customerPhone(testPhone)
                .deliveryAddress("Sousse")
                .items(List.of(OrderItemRequest.builder().productId(testProduct.getId()).quantity(1).build()))
                .build();
        OrderDto orderC = orderService.createOrder(reqC);
        createdOrderIds.add(orderC.getId());

        // Cancel Order C
        orderService.cancel(orderC.getId());

        // Update createdAt of orderC to past
        Order entityC = orderRepository.findById(orderC.getId()).orElseThrow();
        entityC.setCreatedAt(LocalDateTime.now().minusDays(10));
        orderRepository.save(entityC);

        // Create Order B (middle)
        CreateOrderRequest reqB = CreateOrderRequest.builder()
                .customerName("Client Multiple")
                .customerPhone(testPhone)
                .deliveryAddress("Sousse")
                .items(List.of(OrderItemRequest.builder().productId(testProduct.getId()).quantity(1).build()))
                .build();
        OrderDto orderB = orderService.createOrder(reqB);
        createdOrderIds.add(orderB.getId());

        // Confirm Order B
        orderService.confirm(orderB.getId());

        Order entityB = orderRepository.findById(orderB.getId()).orElseThrow();
        entityB.setCreatedAt(LocalDateTime.now().minusDays(5));
        orderRepository.save(entityB);

        // Create Order A (newest)
        CreateOrderRequest reqA = CreateOrderRequest.builder()
                .customerName("Client Multiple")
                .customerPhone(testPhone)
                .deliveryAddress("Sousse")
                .items(List.of(OrderItemRequest.builder().productId(testProduct.getId()).quantity(1).build()))
                .build();
        OrderDto orderA = orderService.createOrder(reqA);
        createdOrderIds.add(orderA.getId());

        // Query tracking via service
        List<OrderTrackingDto> trackingOrders = orderService.trackOrdersByPhone(testPhone);

        assertEquals(3, trackingOrders.size());
        assertEquals(orderA.getId(), trackingOrders.get(0).getId());
        assertEquals(OrderStatus.PENDING, trackingOrders.get(0).getStatus());

        assertEquals(orderB.getId(), trackingOrders.get(1).getId());
        assertEquals(OrderStatus.CONFIRMED, trackingOrders.get(1).getStatus());

        assertEquals(orderC.getId(), trackingOrders.get(2).getId());
        assertEquals(OrderStatus.CANCELLED, trackingOrders.get(2).getStatus());
    }

    @Test
    @DisplayName("Tracking: Historical price remains unchanged even when product price is updated")
    void testTrackingHistoricalPriceInvariance() {
        String testPhone = "20333333";

        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Client Prix")
                .customerPhone(testPhone)
                .deliveryAddress("Monastir")
                .items(List.of(
                        OrderItemRequest.builder().productId(testProduct.getId()).quantity(1).build()
                ))
                .build();

        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());

        // Modify current Product price from 81.500 to 90.000
        testProduct.setPrice(new BigDecimal("90.000"));
        productRepository.save(testProduct);

        // Track orders: historical unitPrice must remain 81.500
        List<OrderTrackingDto> tracking = orderService.trackOrdersByPhone(testPhone);
        assertFalse(tracking.isEmpty());
        OrderTrackingDto trackedOrder = tracking.get(0);
        assertEquals(new BigDecimal("81.500"), trackedOrder.getItems().get(0).getUnitPrice());
        assertEquals(new BigDecimal("81.500"), trackedOrder.getTotalAmount());
    }

    @Test
    @DisplayName("Tracking: White space normalization allows searching '20 444 444' or '20444444'")
    void testTrackingPhoneNormalization() {
        String storedPhone = "20 444 444";

        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Client Espace")
                .customerPhone(storedPhone)
                .deliveryAddress("Tunis")
                .items(List.of(
                        OrderItemRequest.builder().productId(testProduct.getId()).quantity(1).build()
                ))
                .build();

        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());

        // Search with no space
        List<OrderTrackingDto> foundNoSpace = orderService.trackOrdersByPhone("20444444");
        assertEquals(1, foundNoSpace.size());
        assertEquals(created.getId(), foundNoSpace.get(0).getId());

        // Search with space
        List<OrderTrackingDto> foundWithSpace = orderService.trackOrdersByPhone(" 20 444 444 ");
        assertEquals(1, foundWithSpace.size());
        assertEquals(created.getId(), foundWithSpace.get(0).getId());
    }

    @Test
    @DisplayName("Tracking: Tracking operation is strictly READ ONLY and does NOT change stock")
    void testTrackingDoesNotAlterStock() {
        String testPhone = "20555555";

        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Client Stock Invariance")
                .customerPhone(testPhone)
                .deliveryAddress("Tunis")
                .items(List.of(
                        OrderItemRequest.builder().productId(testProduct.getId()).quantity(2).build()
                ))
                .build();

        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());

        // Check stock before tracking
        Product pBefore = productRepository.findById(testProduct.getId()).orElseThrow();
        int stockBefore = pBefore.getStockQuantity();

        // Perform multiple tracking queries
        orderService.trackOrdersByPhone(testPhone);
        orderService.trackOrdersByPhone(testPhone);

        // Check stock after tracking
        Product pAfter = productRepository.findById(testProduct.getId()).orElseThrow();
        assertEquals(stockBefore, pAfter.getStockQuantity());
    }
}
