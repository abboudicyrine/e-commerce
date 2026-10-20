package com.ecommerce.stock.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.order.entity.Order;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.productimage.entity.ProductImage;
import com.ecommerce.productimage.repository.ProductImageRepository;
import com.ecommerce.stock.dto.RestockRequest;
import com.ecommerce.stock.dto.StockAdjustmentRequest;
import com.ecommerce.stock.dto.StockMovementDto;
import com.ecommerce.stock.dto.StockProductDto;
import com.ecommerce.stock.entity.StockMovement;
import com.ecommerce.stock.entity.StockMovementType;
import com.ecommerce.stock.mapper.StockMovementMapper;
import com.ecommerce.stock.repository.StockMovementRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductImageRepository productImageRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Spy
    private StockMovementMapper stockMovementMapper = new StockMovementMapper();

    @InjectMocks
    private StockService stockService;

    private Product sampleProduct;

    @BeforeEach
    void setUp() {
        sampleProduct = Product.builder()
                .id(1L)
                .name("Sac Cabas Cuir")
                .slug("sac-cabas-cuir")
                .price(new BigDecimal("120.000"))
                .stockQuantity(10)
                .active(true)
                .build();
    }

    @Nested
    @DisplayName("Catalog Stock Query Tests")
    class StockQueryTests {

        @Test
        @DisplayName("Should return all products with stock information")
        void shouldReturnStockProducts() {
            ProductImage mainImg = ProductImage.builder()
                    .id(10L)
                    .fileName("cabas.jpg")
                    .mainImage(true)
                    .product(sampleProduct)
                    .build();

            when(productRepository.findAll(any(Sort.class))).thenReturn(List.of(sampleProduct));
            when(productImageRepository.findByMainImageTrueAndProductIdIn(List.of(1L))).thenReturn(List.of(mainImg));

            List<StockProductDto> result = stockService.getStockProducts();

            assertNotNull(result);
            assertEquals(1, result.size());
            assertEquals("Sac Cabas Cuir", result.get(0).getName());
            assertEquals(10, result.get(0).getStockQuantity());
            assertEquals("/api/public/images/products/1/cabas.jpg", result.get(0).getMainImageUrl());
        }

        @Test
        @DisplayName("Should return empty list when no products exist")
        void shouldReturnEmptyWhenNoProducts() {
            when(productRepository.findAll(any(Sort.class))).thenReturn(Collections.emptyList());

            List<StockProductDto> result = stockService.getStockProducts();

            assertNotNull(result);
            assertTrue(result.isEmpty());
        }

        @Test
        @DisplayName("Should return product stock by ID")
        void shouldReturnProductStockById() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(productImageRepository.findByProductIdAndMainImageTrue(1L)).thenReturn(Optional.empty());

            StockProductDto result = stockService.getStockProductById(1L);

            assertNotNull(result);
            assertEquals(1L, result.getId());
            assertEquals(10, result.getStockQuantity());
            assertNull(result.getMainImageUrl());
        }

        @Test
        @DisplayName("Should throw ResourceNotFoundException when product does not exist")
        void shouldThrowWhenProductNotFound() {
            when(productRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> stockService.getStockProductById(99L));
        }
    }

    @Nested
    @DisplayName("Product Movements Query Tests")
    class MovementQueryTests {

        @Test
        @DisplayName("Should return movement history ordered by createdAt DESC")
        void shouldReturnMovementsForProduct() {
            when(productRepository.existsById(1L)).thenReturn(true);

            StockMovement m1 = StockMovement.builder()
                    .id(101L)
                    .product(sampleProduct)
                    .type(StockMovementType.IN)
                    .quantityChange(5)
                    .stockBefore(10)
                    .stockAfter(15)
                    .reason("Réception")
                    .createdAt(LocalDateTime.now())
                    .build();

            when(stockMovementRepository.findByProductIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(m1));

            List<StockMovementDto> result = stockService.getProductMovements(1L);

            assertNotNull(result);
            assertEquals(1, result.size());
            assertEquals(StockMovementType.IN, result.get(0).getType());
            assertEquals(5, result.get(0).getQuantityChange());
            assertEquals(10, result.get(0).getStockBefore());
            assertEquals(15, result.get(0).getStockAfter());
        }

        @Test
        @DisplayName("Should throw ResourceNotFoundException when product does not exist")
        void shouldThrowWhenGettingMovementsForNonExistentProduct() {
            when(productRepository.existsById(99L)).thenReturn(false);

            assertThrows(ResourceNotFoundException.class, () -> stockService.getProductMovements(99L));
            verify(stockMovementRepository, never()).findByProductIdOrderByCreatedAtDesc(any());
        }
    }

    @Nested
    @DisplayName("Restock Tests")
    class RestockTests {

        @Test
        @DisplayName("Should restock product successfully with pessimistic lock")
        void shouldRestockSuccessfully() {
            sampleProduct.setStockQuantity(10);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(sampleProduct));
            when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(inv -> {
                StockMovement sm = inv.getArgument(0);
                sm.setId(200L);
                return sm;
            });

            RestockRequest request = RestockRequest.builder()
                    .quantity(5)
                    .reason("Livraison fournisseur M")
                    .build();

            StockMovementDto result = stockService.restock(1L, request);

            assertNotNull(result);
            assertEquals(15, sampleProduct.getStockQuantity());
            assertEquals(StockMovementType.IN, result.getType());
            assertEquals(5, result.getQuantityChange());
            assertEquals(10, result.getStockBefore());
            assertEquals(15, result.getStockAfter());
            assertEquals("Livraison fournisseur M", result.getReason());

            ArgumentCaptor<StockMovement> captor = ArgumentCaptor.forClass(StockMovement.class);
            verify(stockMovementRepository).save(captor.capture());
            StockMovement savedMovement = captor.getValue();
            assertEquals(sampleProduct, savedMovement.getProduct());
            assertEquals(5, savedMovement.getQuantityChange());
            assertEquals(10, savedMovement.getStockBefore());
            assertEquals(15, savedMovement.getStockAfter());
        }

        @Test
        @DisplayName("Should use default reason when none provided")
        void shouldUseDefaultReasonWhenRestockReasonOmitted() {
            sampleProduct.setStockQuantity(3);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(sampleProduct));
            when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(inv -> inv.getArgument(0));

            RestockRequest request = RestockRequest.builder()
                    .quantity(7)
                    .reason(null)
                    .build();

            StockMovementDto result = stockService.restock(1L, request);

            assertEquals("Réception fournisseur", result.getReason());
            assertEquals(10, sampleProduct.getStockQuantity());
        }

        @Test
        @DisplayName("Should throw BusinessException when quantity is zero or negative")
        void shouldThrowWhenRestockQuantityInvalid() {
            RestockRequest reqZero = RestockRequest.builder().quantity(0).build();
            assertThrows(BusinessException.class, () -> stockService.restock(1L, reqZero));

            RestockRequest reqNegative = RestockRequest.builder().quantity(-5).build();
            assertThrows(BusinessException.class, () -> stockService.restock(1L, reqNegative));

            verify(productRepository, never()).findByIdForUpdate(any());
        }
    }

    @Nested
    @DisplayName("Stock Adjustment Tests")
    class StockAdjustmentTests {

        @Test
        @DisplayName("Should adjust stock downwards and compute negative quantityChange")
        void shouldAdjustStockDownwards() {
            sampleProduct.setStockQuantity(10);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(sampleProduct));
            when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(inv -> inv.getArgument(0));

            StockAdjustmentRequest request = StockAdjustmentRequest.builder()
                    .newStock(6)
                    .reason("Inventaire fin de mois - casse")
                    .build();

            StockMovementDto result = stockService.adjust(1L, request);

            assertNotNull(result);
            assertEquals(6, sampleProduct.getStockQuantity());
            assertEquals(StockMovementType.ADJUSTMENT, result.getType());
            assertEquals(-4, result.getQuantityChange());
            assertEquals(10, result.getStockBefore());
            assertEquals(6, result.getStockAfter());
            assertEquals("Inventaire fin de mois - casse", result.getReason());
        }

        @Test
        @DisplayName("Should adjust stock upwards and compute positive quantityChange")
        void shouldAdjustStockUpwards() {
            sampleProduct.setStockQuantity(10);
            when(productRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(sampleProduct));
            when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(inv -> inv.getArgument(0));

            StockAdjustmentRequest request = StockAdjustmentRequest.builder()
                    .newStock(14)
                    .reason("Inventaire physique - surplus trouvé")
                    .build();

            StockMovementDto result = stockService.adjust(1L, request);

            assertEquals(14, sampleProduct.getStockQuantity());
            assertEquals(4, result.getQuantityChange());
            assertEquals(10, result.getStockBefore());
            assertEquals(14, result.getStockAfter());
        }

        @Test
        @DisplayName("Should throw BusinessException when newStock is negative")
        void shouldThrowWhenNewStockNegative() {
            StockAdjustmentRequest request = StockAdjustmentRequest.builder()
                    .newStock(-2)
                    .reason("Erreur")
                    .build();

            assertThrows(BusinessException.class, () -> stockService.adjust(1L, request));
            verify(productRepository, never()).findByIdForUpdate(any());
        }

        @Test
        @DisplayName("Should throw BusinessException when reason is blank")
        void shouldThrowWhenReasonIsBlank() {
            StockAdjustmentRequest request = StockAdjustmentRequest.builder()
                    .newStock(5)
                    .reason("   ")
                    .build();

            assertThrows(BusinessException.class, () -> stockService.adjust(1L, request));
            verify(productRepository, never()).findByIdForUpdate(any());
        }
    }

    @Nested
    @DisplayName("Lifecycle Stock Movements")
    class LifecycleMovementsTests {

        @Test
        @DisplayName("Should create INITIAL movement when product created with positive stock")
        void shouldCreateInitialMovement() {
            stockService.createInitialMovement(sampleProduct, 10);

            ArgumentCaptor<StockMovement> captor = ArgumentCaptor.forClass(StockMovement.class);
            verify(stockMovementRepository).save(captor.capture());

            StockMovement movement = captor.getValue();
            assertEquals(sampleProduct, movement.getProduct());
            assertEquals(StockMovementType.INITIAL, movement.getType());
            assertEquals(10, movement.getQuantityChange());
            assertEquals(0, movement.getStockBefore());
            assertEquals(10, movement.getStockAfter());
            assertEquals("Stock initial", movement.getReason());
        }

        @Test
        @DisplayName("Should not create INITIAL movement if stock is zero")
        void shouldNotCreateInitialMovementWhenZero() {
            stockService.createInitialMovement(sampleProduct, 0);
            verify(stockMovementRepository, never()).save(any());
        }

        @Test
        @DisplayName("Should record OUT movement upon order delivery")
        void shouldRecordOrderOutMovement() {
            Order order = Order.builder()
                    .id(43L)
                    .customerName("Cyrine Abboudi")
                    .build();

            stockService.recordOrderDeliveryMovement(sampleProduct, order, 2, 10, 8);

            ArgumentCaptor<StockMovement> captor = ArgumentCaptor.forClass(StockMovement.class);
            verify(stockMovementRepository).save(captor.capture());

            StockMovement movement = captor.getValue();
            assertEquals(sampleProduct, movement.getProduct());
            assertEquals(StockMovementType.OUT, movement.getType());
            assertEquals(-2, movement.getQuantityChange());
            assertEquals(10, movement.getStockBefore());
            assertEquals(8, movement.getStockAfter());
            assertEquals(order, movement.getOrder());
            assertEquals("CMD-0043", movement.getOrderReference());
            assertEquals("Livraison commande CMD-0043", movement.getReason());
        }

        @Test
        @DisplayName("hasOrderOutMovement should return boolean from repository")
        void shouldCheckIfOrderHasOutMovement() {
            when(stockMovementRepository.existsByOrderIdAndType(43L, StockMovementType.OUT)).thenReturn(true);
            assertTrue(stockService.hasOrderOutMovement(43L));
        }

        @Test
        @DisplayName("hasMovements should return boolean from repository")
        void shouldCheckIfProductHasMovements() {
            when(stockMovementRepository.existsByProductId(1L)).thenReturn(true);
            when(stockMovementRepository.existsByProductId(2L)).thenReturn(false);

            assertTrue(stockService.hasMovements(1L));
            assertFalse(stockService.hasMovements(2L));
        }
    }
}
