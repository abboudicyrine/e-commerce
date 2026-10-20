package com.ecommerce.order;

import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemRequest;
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

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class OrderStockIntegrationTest {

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
    private final List<Long> createdOrderIds = new java.util.ArrayList<>();

    @BeforeEach
    void setUp() {
        testCategory = categoryRepository.save(Category.builder()
                .name("Catégorie Test Intégration")
                .slug("categorie-test-integration")
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Produit Test Stock")
                .slug("produit-test-stock")
                .price(new BigDecimal("50.000"))
                .stockQuantity(10)
                .active(true)
                .category(testCategory)
                .build());
    }

    @AfterEach
    void tearDown() {
        for (Long orderId : createdOrderIds) {
            if (orderRepository.existsById(orderId)) {
                orderRepository.deleteById(orderId);
            }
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
    @DisplayName("Creation and confirmation keep stock unchanged, delivery decrements stock to 7")
    void shouldKeepStockOnCreateAndConfirmAndDecrementOnDeliver() {
        // Product stock = 10
        // Order quantity = 3
        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Client Test Integration")
                .customerPhone("99887766")
                .deliveryAddress("Tunis")
                .items(List.of(
                        OrderItemRequest.builder()
                                .productId(testProduct.getId())
                                .quantity(3)
                                .build()
                ))
                .build();

        // 1. Creation
        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());

        assertNotNull(created);
        assertEquals(OrderStatus.PENDING, created.getStatus());

        // Verify stock remains 10 in database
        Product afterCreate = productRepository.findById(testProduct.getId()).orElseThrow();
        assertEquals(10, afterCreate.getStockQuantity());

        // 2. Confirmation (V3: does NOT decrement stock)
        OrderDto confirmed = orderService.confirm(created.getId());

        assertEquals(OrderStatus.CONFIRMED, confirmed.getStatus());

        Product afterConfirm = productRepository.findById(testProduct.getId()).orElseThrow();
        assertEquals(10, afterConfirm.getStockQuantity());

        // 3. Delivery (V3: decrements stock: 10 - 3 = 7)
        OrderDto delivered = orderService.deliver(created.getId());

        assertEquals(OrderStatus.DELIVERED, delivered.getStatus());

        Product afterDeliver = productRepository.findById(testProduct.getId()).orElseThrow();
        assertEquals(7, afterDeliver.getStockQuantity());
    }

    @Test
    @DisplayName("When stock is insufficient at delivery, delivery fails, stock remains unchanged, order stays CONFIRMED")
    void shouldFailDeliveryWhenStockInsufficientAndKeepStockAndStatus() {
        // Product initial stock = 10, order requested quantity = 3
        CreateOrderRequest request = CreateOrderRequest.builder()
                .customerName("Client Test Conflit")
                .customerPhone("99887766")
                .deliveryAddress("Sousse")
                .items(List.of(
                        OrderItemRequest.builder()
                                .productId(testProduct.getId())
                                .quantity(3)
                                .build()
                ))
                .build();

        OrderDto created = orderService.createOrder(request);
        createdOrderIds.add(created.getId());
        assertEquals(OrderStatus.PENDING, created.getStatus());

        // Confirm order
        OrderDto confirmed = orderService.confirm(created.getId());
        assertEquals(OrderStatus.CONFIRMED, confirmed.getStatus());

        // Simulate stock drop to 2 before admin delivery validation
        testProduct.setStockQuantity(2);
        productRepository.save(testProduct);

        // Delivery must fail
        assertThrows(BusinessException.class, () -> orderService.deliver(created.getId()));

        // Verify stock remains 2
        Product afterFailedDeliver = productRepository.findById(testProduct.getId()).orElseThrow();
        assertEquals(2, afterFailedDeliver.getStockQuantity());

        // Verify order remains CONFIRMED
        OrderDto orderAfterFailure = orderService.findById(created.getId());
        assertEquals(OrderStatus.CONFIRMED, orderAfterFailure.getStatus());
    }
}
