package com.ecommerce.order.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.notification.service.NotificationService;
import com.ecommerce.order.dto.CreateOrderRequest;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.dto.OrderItemRequest;
import com.ecommerce.order.dto.OrderTrackingDto;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.mapper.OrderMapper;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.stock.service.StockService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final OrderMapper orderMapper;
    private final StockService stockService;
    private final NotificationService notificationService;

    @Transactional
    public OrderDto createOrder(CreateOrderRequest request) {
        if (request == null) {
            throw new BusinessException("Order request cannot be null");
        }

        if (request.getCustomerName() == null || request.getCustomerName().trim().isEmpty()) {
            throw new BusinessException("Customer name is required");
        }

        if (request.getCustomerPhone() == null || request.getCustomerPhone().trim().isEmpty()) {
            throw new BusinessException("Customer phone is required");
        }

        if (request.getDeliveryAddress() == null || request.getDeliveryAddress().trim().isEmpty()) {
            throw new BusinessException("Delivery address is required");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new BusinessException("Order must contain at least one item");
        }

        // Merge duplicate lines for the same productId
        Map<Long, Integer> productQuantities = new LinkedHashMap<>();
        for (OrderItemRequest item : request.getItems()) {
            if (item == null || item.getProductId() == null) {
                throw new BusinessException("Product ID is required");
            }
            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new BusinessException("Quantity must be greater than 0");
            }
            productQuantities.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }

        Order order = Order.builder()
                .customerName(request.getCustomerName().trim())
                .customerPhone(request.getCustomerPhone().trim())
                .customerEmail(request.getCustomerEmail() != null && !request.getCustomerEmail().trim().isEmpty()
                        ? request.getCustomerEmail().trim() : null)
                .deliveryAddress(request.getDeliveryAddress().trim())
                .notes(request.getNotes() != null && !request.getNotes().trim().isEmpty()
                        ? request.getNotes().trim() : null)
                .status(OrderStatus.PENDING)
                .totalAmount(BigDecimal.ZERO)
                .items(new ArrayList<>())
                .build();

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : productQuantities.entrySet()) {
            Long productId = entry.getKey();
            Integer quantity = entry.getValue();

            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BusinessException(String.format("Product '%s' is inactive", product.getName()));
            }

            int availableStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
            if (availableStock < quantity) {
                throw new BusinessException(String.format(
                        "Insufficient stock for product '%s'. Available: %d, Requested: %d",
                        product.getName(), availableStock, quantity));
            }

            // Snapshot product data
            String productName = product.getName();
            BigDecimal unitPrice = product.getPrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));

            OrderItem orderItem = OrderItem.builder()
                    .product(product)
                    .productName(productName)
                    .unitPrice(unitPrice)
                    .quantity(quantity)
                    .lineTotal(lineTotal)
                    .build();

            order.addItem(orderItem);
            totalAmount = totalAmount.add(lineTotal);
        }

        order.setTotalAmount(totalAmount);

        // Note: stock is NOT decremented at creation time
        Order savedOrder = orderRepository.save(order);
        notificationService.createNewOrderNotification(savedOrder);
        return orderMapper.toDto(savedOrder);
    }

    @Transactional
    public OrderDto confirm(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (order.getStatus() == OrderStatus.CONFIRMED) {
            throw new BusinessException("Order is already confirmed");
        }

        if (order.getStatus() == OrderStatus.DELIVERED) {
            throw new BusinessException("Cannot confirm a delivered order");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Cannot confirm a cancelled order");
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("Only PENDING orders can be confirmed");
        }

        // Confirmation does NOT decrement stock or record inventory movement
        order.setStatus(OrderStatus.CONFIRMED);
        if (order.getConfirmedAt() == null) {
            order.setConfirmedAt(LocalDateTime.now());
        }
        Order savedOrder = orderRepository.save(order);
        return orderMapper.toDto(savedOrder);
    }

    @Transactional
    public OrderDto cancel(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (order.getStatus() == OrderStatus.CONFIRMED) {
            throw new BusinessException("Cannot cancel a confirmed order");
        }

        if (order.getStatus() == OrderStatus.DELIVERED) {
            throw new BusinessException("Cannot cancel a delivered order");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Order is already cancelled");
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("Only PENDING orders can be cancelled");
        }

        // Stock is NOT modified when cancelling a PENDING order
        order.setStatus(OrderStatus.CANCELLED);
        Order savedOrder = orderRepository.save(order);
        return orderMapper.toDto(savedOrder);
    }

    @Transactional
    public OrderDto deliver(Long id) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (order.getStatus() == OrderStatus.DELIVERED) {
            throw new BusinessException("Order is already delivered");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Cannot deliver a cancelled order");
        }

        if (order.getStatus() == OrderStatus.PENDING) {
            throw new BusinessException("Cannot deliver an unconfirmed order. Please confirm the order first");
        }

        if (order.getStatus() != OrderStatus.CONFIRMED) {
            throw new BusinessException("Only CONFIRMED orders can be delivered");
        }

        if (order.getItems() == null || order.getItems().isEmpty()) {
            throw new BusinessException("Order contains no items");
        }

        // Concurrency & Compatibility: check if stock was already decremented (e.g. legacy confirmed orders)
        boolean stockAlreadyDecremented = stockService.hasOrderOutMovement(order.getId());

        if (!stockAlreadyDecremented) {
            // Aggregate quantities by product id in ascending order to acquire pessimistic locks deterministically
            Map<Long, Integer> productQuantities = new TreeMap<>();
            for (OrderItem item : order.getItems()) {
                if (item.getProduct() == null || item.getProduct().getId() == null) {
                    throw new BusinessException("Order item is missing product reference");
                }
                int qty = item.getQuantity() != null ? item.getQuantity() : 0;
                if (qty <= 0) {
                    throw new BusinessException("Order item quantity must be greater than 0");
                }
                productQuantities.merge(item.getProduct().getId(), qty, Integer::sum);
            }

            // Phase 1: Lock products in deterministic order and validate stock availability for all items
            Map<Product, Integer> productsToDeduct = new LinkedHashMap<>();
            for (Map.Entry<Long, Integer> entry : productQuantities.entrySet()) {
                Long productId = entry.getKey();
                Integer quantity = entry.getValue();

                Product product = productRepository.findByIdForUpdate(productId)
                        .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

                int currentStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                if (currentStock < quantity) {
                    throw new BusinessException(String.format(
                            "Insufficient stock for product '%s'. Available: %d, Required: %d",
                            product.getName(), currentStock, quantity));
                }

                productsToDeduct.put(product, quantity);
            }

            // Phase 2: Deduct stock from products and record StockMovement OUT
            for (Map.Entry<Product, Integer> entry : productsToDeduct.entrySet()) {
                Product product = entry.getKey();
                int quantity = entry.getValue();
                int stockBefore = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                int stockAfter = stockBefore - quantity;
                product.setStockQuantity(stockAfter);
                productRepository.save(product);

                stockService.recordOrderDeliveryMovement(product, order, quantity, stockBefore, stockAfter);
            }
        }

        order.setStatus(OrderStatus.DELIVERED);
        if (order.getDeliveredAt() == null) {
            order.setDeliveredAt(LocalDateTime.now());
        }
        Order savedOrder = orderRepository.save(order);
        return orderMapper.toDto(savedOrder);
    }

    public OrderDto findById(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));
        return orderMapper.toDto(order);
    }

    public List<OrderDto> findAll() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(orderMapper::toDto)
                .toList();
    }

    public List<OrderTrackingDto> trackOrdersByPhone(String phone) {
        if (phone == null || phone.trim().isEmpty()) {
            return Collections.emptyList();
        }
        String cleanPhone = phone.trim().replaceAll("\\s+", "");
        return orderRepository.findByCustomerPhoneNormalizedOrderByCreatedAtDesc(cleanPhone).stream()
                .map(orderMapper::toTrackingDto)
                .toList();
    }
}
