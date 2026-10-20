package com.ecommerce.order.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.mapper.OrderMapper;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private com.ecommerce.stock.service.StockService stockService;

    @Mock
    private com.ecommerce.notification.service.NotificationService notificationService;

    @Spy
    private OrderMapper orderMapper = new OrderMapper();

    @InjectMocks
    private OrderService orderService;

    private Product product1;
    private Product product2;

    @BeforeEach
    void setUp() {
        product1 = Product.builder()
                .id(1L)
                .name("Portefeuille Homme Noir")
                .slug("portefeuille-homme-noir")
                .price(new BigDecimal("49.900"))
                .stockQuantity(10)
                .active(true)
                .build();

        product2 = Product.builder()
                .id(2L)
                .name("Ceinture Cuir")
                .slug("ceinture-cuir")
                .price(new BigDecimal("35.000"))
                .stockQuantity(5)
                .active(true)
                .build();
    }

    @Nested
    @DisplayName("Create Order Tests")
    class CreateOrderTests {

        @Test
        @DisplayName("1. Create order with a single product succeeds")
        void shouldCreateOrderWithSingleProduct() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
                Order o = invocation.getArgument(0);
                o.setId(100L);
                return o;
            });

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed Gdoura")
                    .customerPhone("22123456")
                    .customerEmail("ahmed@example.com")
                    .deliveryAddress("Tunis")
                    .notes("Appeler avant livraison")
                    .items(List.of(
                            OrderItemRequest.builder().productId(1L).quantity(2).build()
                    ))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertNotNull(created);
            assertEquals(100L, created.getId());
            assertEquals("Ahmed Gdoura", created.getCustomerName());
            assertEquals(OrderStatus.PENDING, created.getStatus());
            assertEquals(0, new BigDecimal("99.800").compareTo(created.getTotalAmount()));
            assertEquals(1, created.getItems().size());
            assertEquals(1L, created.getItems().get(0).getProductId());
            assertEquals("Portefeuille Homme Noir", created.getItems().get(0).getProductName());
            assertEquals(0, new BigDecimal("49.900").compareTo(created.getItems().get(0).getUnitPrice()));
            assertEquals(2, created.getItems().get(0).getQuantity());
            assertEquals(0, new BigDecimal("99.800").compareTo(created.getItems().get(0).getLineTotal()));

            // Stock must NOT be decremented on order creation
            assertEquals(10, product1.getStockQuantity());
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("2. Create order with multiple products succeeds")
        void shouldCreateOrderWithMultipleProducts() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(productRepository.findById(2L)).thenReturn(Optional.of(product2));
            when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
                Order o = invocation.getArgument(0);
                o.setId(101L);
                return o;
            });

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Sonia Ben Salem")
                    .customerPhone("98123456")
                    .deliveryAddress("Sousse")
                    .items(List.of(
                            OrderItemRequest.builder().productId(1L).quantity(1).build(),
                            OrderItemRequest.builder().productId(2L).quantity(2).build()
                    ))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertNotNull(created);
            assertEquals(2, created.getItems().size());
            // 49.900 + 2 * 35.000 = 119.900
            assertEquals(0, new BigDecimal("119.900").compareTo(created.getTotalAmount()));
            assertEquals(10, product1.getStockQuantity());
            assertEquals(5, product2.getStockQuantity());
        }

        @Test
        @DisplayName("3. Initial status is PENDING")
        void shouldHavePendingStatusInitially() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(1).build()))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertEquals(OrderStatus.PENDING, created.getStatus());
        }

        @Test
        @DisplayName("4. totalAmount and 5. lineTotal correctly computed with BigDecimal")
        void shouldComputeTotalAndLineTotalCorrectly() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(3).build()))
                    .build();

            OrderDto created = orderService.createOrder(request);

            // 49.900 * 3 = 149.700
            assertEquals(0, new BigDecimal("149.700").compareTo(created.getTotalAmount()));
            assertEquals(0, new BigDecimal("149.700").compareTo(created.getItems().get(0).getLineTotal()));
        }

        @Test
        @DisplayName("6. Product.price is used as truth, 7. productName snapshot, 8. unitPrice snapshot")
        void shouldSnapshotProductNameAndPrice() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(1).build()))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertEquals("Portefeuille Homme Noir", created.getItems().get(0).getProductName());
            assertEquals(0, new BigDecimal("49.900").compareTo(created.getItems().get(0).getUnitPrice()));
        }

        @Test
        @DisplayName("9. Non-existent product throws ResourceNotFoundException")
        void shouldThrowWhenProductDoesNotExist() {
            when(productRepository.findById(999L)).thenReturn(Optional.empty());

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(999L).quantity(1).build()))
                    .build();

            assertThrows(ResourceNotFoundException.class, () -> orderService.createOrder(request));
            verify(orderRepository, never()).save(any());
        }

        @Test
        @DisplayName("10. Inactive product throws BusinessException")
        void shouldThrowWhenProductIsInactive() {
            product1.setActive(false);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(1).build()))
                    .build();

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.createOrder(request));
            assertTrue(ex.getMessage().contains("inactive"));
            verify(orderRepository, never()).save(any());
        }

        @Test
        @DisplayName("11. Insufficient stock at creation throws BusinessException")
        void shouldThrowWhenStockInsufficientAtCreation() {
            product1.setStockQuantity(2);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(5).build()))
                    .build();

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.createOrder(request));
            assertTrue(ex.getMessage().contains("Insufficient stock"));
            verify(orderRepository, never()).save(any());
        }

        @Test
        @DisplayName("12. Stock exactly equal to quantity is accepted")
        void shouldAcceptWhenStockEqualsRequestedQuantity() {
            product1.setStockQuantity(3);
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(3).build()))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertNotNull(created);
            assertEquals(3, product1.getStockQuantity()); // untouched
        }

        @Test
        @DisplayName("13. Quantity 0 throws BusinessException")
        void shouldThrowWhenQuantityIsZero() {
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(0).build()))
                    .build();

            assertThrows(BusinessException.class, () -> orderService.createOrder(request));
        }

        @Test
        @DisplayName("14. Quantity negative throws BusinessException")
        void shouldThrowWhenQuantityIsNegative() {
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(-2).build()))
                    .build();

            assertThrows(BusinessException.class, () -> orderService.createOrder(request));
        }

        @Test
        @DisplayName("15. Empty items throws BusinessException")
        void shouldThrowWhenItemsIsEmpty() {
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(Collections.emptyList())
                    .build();

            assertThrows(BusinessException.class, () -> orderService.createOrder(request));
        }

        @Test
        @DisplayName("16. Two lines with same productId are merged and 17. Total correctly calculated after merge")
        void shouldMergeDuplicateProductLines() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(
                            OrderItemRequest.builder().productId(1L).quantity(2).build(),
                            OrderItemRequest.builder().productId(1L).quantity(3).build()
                    ))
                    .build();

            OrderDto created = orderService.createOrder(request);

            assertEquals(1, created.getItems().size());
            assertEquals(5, created.getItems().get(0).getQuantity());
            // 49.900 * 5 = 249.500
            assertEquals(0, new BigDecimal("249.500").compareTo(created.getTotalAmount()));
            assertEquals(0, new BigDecimal("249.500").compareTo(created.getItems().get(0).getLineTotal()));
            // stock unchanged
            assertEquals(10, product1.getStockQuantity());
        }

        @Test
        @DisplayName("18. PENDING creation leaves Product stock UNCHANGED")
        void shouldNotChangeStockOnCreation() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(product1));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .items(List.of(OrderItemRequest.builder().productId(1L).quantity(4).build()))
                    .build();

            orderService.createOrder(request);

            assertEquals(10, product1.getStockQuantity());
            verify(productRepository, never()).save(any(Product.class));
        }
    }

    @Nested
    @DisplayName("Confirm Order Tests")
    class ConfirmOrderTests {

        private Order pendingOrder;
        private OrderItem orderItem1;
        private OrderItem orderItem2;

        @BeforeEach
        void setUpOrder() {
            orderItem1 = OrderItem.builder()
                    .id(10L)
                    .product(product1)
                    .productName(product1.getName())
                    .unitPrice(product1.getPrice())
                    .quantity(3)
                    .lineTotal(new BigDecimal("149.700"))
                    .build();

            orderItem2 = OrderItem.builder()
                    .id(11L)
                    .product(product2)
                    .productName(product2.getName())
                    .unitPrice(product2.getPrice())
                    .quantity(2)
                    .lineTotal(new BigDecimal("70.000"))
                    .build();

            List<OrderItem> items = new ArrayList<>();
            items.add(orderItem1);
            items.add(orderItem2);

            pendingOrder = Order.builder()
                    .id(50L)
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .status(OrderStatus.PENDING)
                    .totalAmount(new BigDecimal("219.700"))
                    .items(items)
                    .build();

            orderItem1.setOrder(pendingOrder);
            orderItem2.setOrder(pendingOrder);
        }

        @Test
        @DisplayName("1. PENDING -> CONFIRMED succeeds without decrementing stock")
        void shouldConfirmOrderWithoutDecrementingStock() {
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            OrderDto confirmed = orderService.confirm(50L);

            assertEquals(OrderStatus.CONFIRMED, confirmed.getStatus());
            assertNotNull(confirmed.getConfirmedAt());
            // Stock must NOT be decremented on confirmation
            assertEquals(10, product1.getStockQuantity());
            assertEquals(5, product2.getStockQuantity());
            verify(productRepository, never()).save(any(Product.class));
            verify(stockService, never()).recordOrderDeliveryMovement(any(), any(), anyInt(), anyInt(), anyInt());
            verify(stockService, never()).recordOrderOutMovement(any(), any(), anyInt(), anyInt(), anyInt());
        }

        @Test
        @DisplayName("2. Confirming already CONFIRMED order throws BusinessException")
        void shouldThrowWhenConfirmingAlreadyConfirmedOrder() {
            pendingOrder.setStatus(OrderStatus.CONFIRMED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.confirm(50L));
            assertTrue(ex.getMessage().contains("already confirmed"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("3. Confirming CANCELLED order throws BusinessException")
        void shouldThrowWhenConfirmingCancelledOrder() {
            pendingOrder.setStatus(OrderStatus.CANCELLED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.confirm(50L));
            assertTrue(ex.getMessage().contains("Cannot confirm a cancelled order"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("4. Confirming DELIVERED order throws BusinessException")
        void shouldThrowWhenConfirmingDeliveredOrder() {
            pendingOrder.setStatus(OrderStatus.DELIVERED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.confirm(50L));
            assertTrue(ex.getMessage().contains("Cannot confirm a delivered order"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("5. Confirmation does not modify snapshots or totalAmount")
        void shouldPreserveSnapshotsAndTotalOnConfirmation() {
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            OrderDto confirmed = orderService.confirm(50L);

            assertEquals("Portefeuille Homme Noir", confirmed.getItems().get(0).getProductName());
            assertEquals(0, new BigDecimal("49.900").compareTo(confirmed.getItems().get(0).getUnitPrice()));
            assertEquals(0, new BigDecimal("219.700").compareTo(confirmed.getTotalAmount()));
        }

        @Test
        @DisplayName("6. Non-existent order on confirm throws ResourceNotFoundException")
        void shouldThrowWhenOrderNotFoundOnConfirm() {
            when(orderRepository.findById(999L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> orderService.confirm(999L));
        }
    }

    @Nested
    @DisplayName("Deliver Order Tests")
    class DeliverOrderTests {

        private Order confirmedOrder;
        private OrderItem orderItem1;
        private OrderItem orderItem2;

        @BeforeEach
        void setUpOrder() {
            orderItem1 = OrderItem.builder()
                    .id(10L)
                    .product(product1)
                    .productName(product1.getName())
                    .unitPrice(product1.getPrice())
                    .quantity(3)
                    .lineTotal(new BigDecimal("149.700"))
                    .build();

            orderItem2 = OrderItem.builder()
                    .id(11L)
                    .product(product2)
                    .productName(product2.getName())
                    .unitPrice(product2.getPrice())
                    .quantity(2)
                    .lineTotal(new BigDecimal("70.000"))
                    .build();

            List<OrderItem> items = new ArrayList<>();
            items.add(orderItem1);
            items.add(orderItem2);

            confirmedOrder = Order.builder()
                    .id(50L)
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .status(OrderStatus.CONFIRMED)
                    .totalAmount(new BigDecimal("219.700"))
                    .items(items)
                    .build();

            orderItem1.setOrder(confirmedOrder);
            orderItem2.setOrder(confirmedOrder);
        }

        @Test
        @DisplayName("1. CONFIRMED -> DELIVERED decrements stock and records OUT movement")
        void shouldDeliverOrderAndDecrementStock() {
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));
            when(stockService.hasOrderOutMovement(50L)).thenReturn(false);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(product1));
            when(productRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(product2));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            OrderDto delivered = orderService.deliver(50L);

            assertEquals(OrderStatus.DELIVERED, delivered.getStatus());
            assertNotNull(delivered.getDeliveredAt());
            // Product 1: 10 - 3 = 7
            assertEquals(7, product1.getStockQuantity());
            // Product 2: 5 - 2 = 3
            assertEquals(3, product2.getStockQuantity());
            verify(orderRepository).findByIdForUpdate(50L);
            verify(productRepository).save(product1);
            verify(productRepository).save(product2);
            verify(stockService).recordOrderDeliveryMovement(product1, confirmedOrder, 3, 10, 7);
            verify(stockService).recordOrderDeliveryMovement(product2, confirmedOrder, 2, 5, 3);
        }

        @Test
        @DisplayName("2. Delivering legacy confirmed order with existing movement does NOT decrement stock again")
        void shouldDeliverLegacyOrderWithoutDecrementingStockAgain() {
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));
            when(stockService.hasOrderOutMovement(50L)).thenReturn(true);
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            OrderDto delivered = orderService.deliver(50L);

            assertEquals(OrderStatus.DELIVERED, delivered.getStatus());
            assertNotNull(delivered.getDeliveredAt());
            // Stock must NOT be decremented again
            assertEquals(10, product1.getStockQuantity());
            assertEquals(5, product2.getStockQuantity());
            verify(orderRepository).findByIdForUpdate(50L);
            verify(productRepository, never()).findByIdForUpdate(anyLong());
            verify(productRepository, never()).save(any(Product.class));
            verify(stockService, never()).recordOrderDeliveryMovement(any(), any(), anyInt(), anyInt(), anyInt());
        }

        @Test
        @DisplayName("3. Insufficient stock on delivery throws BusinessException and rolls back")
        void shouldThrowWhenStockInsufficientOnDelivery() {
            product1.setStockQuantity(2); // needs 3

            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));
            when(stockService.hasOrderOutMovement(50L)).thenReturn(false);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(product1));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.deliver(50L));
            assertTrue(ex.getMessage().contains("Insufficient stock"));

            // No product stock decremented partially
            assertEquals(2, product1.getStockQuantity());
            assertEquals(5, product2.getStockQuantity());
            verify(productRepository, never()).save(any(Product.class));

            // Order status remains CONFIRMED
            assertEquals(OrderStatus.CONFIRMED, confirmedOrder.getStatus());
        }

        @Test
        @DisplayName("4. When second product lacks stock, first product is NOT decremented")
        void shouldNotPartiallyDecrementWhenSecondProductLacksStockOnDelivery() {
            product1.setStockQuantity(10); // ok
            product2.setStockQuantity(1);  // needs 2

            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));
            when(stockService.hasOrderOutMovement(50L)).thenReturn(false);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(product1));
            when(productRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(product2));

            assertThrows(BusinessException.class, () -> orderService.deliver(50L));

            assertEquals(10, product1.getStockQuantity());
            assertEquals(1, product2.getStockQuantity());
            verify(productRepository, never()).save(any(Product.class));
            assertEquals(OrderStatus.CONFIRMED, confirmedOrder.getStatus());
        }

        @Test
        @DisplayName("5. Delivering already DELIVERED order throws BusinessException")
        void shouldThrowWhenDeliveringAlreadyDeliveredOrder() {
            confirmedOrder.setStatus(OrderStatus.DELIVERED);
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.deliver(50L));
            assertTrue(ex.getMessage().contains("already delivered"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("6. Delivering CANCELLED order throws BusinessException")
        void shouldThrowWhenDeliveringCancelledOrder() {
            confirmedOrder.setStatus(OrderStatus.CANCELLED);
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.deliver(50L));
            assertTrue(ex.getMessage().contains("Cannot deliver a cancelled order"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("7. Direct PENDING -> DELIVERED is forbidden and throws BusinessException")
        void shouldThrowWhenDeliveringPendingOrder() {
            confirmedOrder.setStatus(OrderStatus.PENDING);
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.deliver(50L));
            assertTrue(ex.getMessage().contains("Cannot deliver an unconfirmed order"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("8. Non-existent order on deliver throws ResourceNotFoundException")
        void shouldThrowWhenOrderNotFoundOnDeliver() {
            when(orderRepository.findByIdForUpdate(999L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> orderService.deliver(999L));
        }

        @Test
        @DisplayName("9. Pessimistic lock is acquired in ascending product ID order")
        void shouldAcquireLocksInAscendingOrderOnDeliver() {
            when(orderRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(confirmedOrder));
            when(stockService.hasOrderOutMovement(50L)).thenReturn(false);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(product1));
            when(productRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(product2));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            orderService.deliver(50L);

            var inOrder = inOrder(productRepository);
            inOrder.verify(productRepository).findByIdForUpdate(1L);
            inOrder.verify(productRepository).findByIdForUpdate(2L);
        }
    }

    @Nested
    @DisplayName("Cancel Order Tests")
    class CancelOrderTests {

        private Order pendingOrder;

        @BeforeEach
        void setUpOrder() {
            pendingOrder = Order.builder()
                    .id(50L)
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .status(OrderStatus.PENDING)
                    .totalAmount(new BigDecimal("99.800"))
                    .items(new ArrayList<>())
                    .build();
        }

        @Test
        @DisplayName("1. PENDING -> CANCELLED succeeds and 2. stock unchanged")
        void shouldCancelPendingOrderWithoutChangingStock() {
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

            OrderDto cancelled = orderService.cancel(50L);

            assertEquals(OrderStatus.CANCELLED, cancelled.getStatus());
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("3. CONFIRMED -> cancel is forbidden and throws BusinessException")
        void shouldThrowWhenCancellingConfirmedOrder() {
            pendingOrder.setStatus(OrderStatus.CONFIRMED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.cancel(50L));
            assertTrue(ex.getMessage().contains("Cannot cancel a confirmed order"));
            verify(orderRepository, never()).save(any(Order.class));
        }

        @Test
        @DisplayName("4. CANCELLED -> cancel throws BusinessException")
        void shouldThrowWhenCancellingAlreadyCancelledOrder() {
            pendingOrder.setStatus(OrderStatus.CANCELLED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.cancel(50L));
            assertTrue(ex.getMessage().contains("already cancelled"));
        }

        @Test
        @DisplayName("5. Non-existent order on cancel throws ResourceNotFoundException")
        void shouldThrowWhenOrderNotFoundOnCancel() {
            when(orderRepository.findById(999L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> orderService.cancel(999L));
        }

        @Test
        @DisplayName("6. DELIVERED -> cancel is forbidden and throws BusinessException")
        void shouldThrowWhenCancellingDeliveredOrder() {
            pendingOrder.setStatus(OrderStatus.DELIVERED);
            when(orderRepository.findById(50L)).thenReturn(Optional.of(pendingOrder));

            BusinessException ex = assertThrows(BusinessException.class, () -> orderService.cancel(50L));
            assertTrue(ex.getMessage().contains("Cannot cancel a delivered order"));
            verify(orderRepository, never()).save(any(Order.class));
        }
    }

    @Nested
    @DisplayName("Find Order Tests")
    class FindOrderTests {

        @Test
        @DisplayName("Find by id succeeds when found")
        void shouldFindOrderById() {
            Order order = Order.builder()
                    .id(1L)
                    .customerName("Ahmed")
                    .customerPhone("22123456")
                    .deliveryAddress("Tunis")
                    .status(OrderStatus.PENDING)
                    .totalAmount(new BigDecimal("50.000"))
                    .build();

            when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

            OrderDto dto = orderService.findById(1L);

            assertNotNull(dto);
            assertEquals(1L, dto.getId());
            assertEquals("Ahmed", dto.getCustomerName());
        }

        @Test
        @DisplayName("Find by id throws ResourceNotFoundException when non-existent")
        void shouldThrowWhenOrderNotFoundById() {
            when(orderRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> orderService.findById(99L));
        }

        @Test
        @DisplayName("Find all orders returns list in descending createdAt order")
        void shouldFindAllOrders() {
            Order o1 = Order.builder().id(1L).customerName("C1").customerPhone("111").deliveryAddress("A1").status(OrderStatus.PENDING).totalAmount(BigDecimal.TEN).build();
            Order o2 = Order.builder().id(2L).customerName("C2").customerPhone("222").deliveryAddress("A2").status(OrderStatus.CONFIRMED).totalAmount(BigDecimal.TEN).build();

            when(orderRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(o2, o1));

            List<OrderDto> list = orderService.findAll();

            assertEquals(2, list.size());
            assertEquals(2L, list.get(0).getId());
            assertEquals(1L, list.get(1).getId());
        }
    }
}
