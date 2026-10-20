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
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StockService {

    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockMovementMapper stockMovementMapper;

    public List<StockProductDto> getStockProducts() {
        List<Product> products = productRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));
        if (products.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> productIds = products.stream().map(Product::getId).toList();
        List<ProductImage> mainImages = productImageRepository.findByMainImageTrueAndProductIdIn(productIds);

        Map<Long, String> mainImageMap = mainImages.stream()
                .filter(img -> img.getProduct() != null && img.getProduct().getId() != null)
                .collect(Collectors.toMap(
                        img -> img.getProduct().getId(),
                        img -> "/api/public/images/products/" + img.getProduct().getId() + "/" + img.getFileName(),
                        (existing, replacing) -> existing
                ));

        return products.stream()
                .map(product -> StockProductDto.builder()
                        .id(product.getId())
                        .name(product.getName())
                        .slug(product.getSlug())
                        .price(product.getPrice())
                        .stockQuantity(product.getStockQuantity() != null ? product.getStockQuantity() : 0)
                        .active(product.getActive())
                        .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                        .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                        .mainImageUrl(mainImageMap.get(product.getId()))
                        .build())
                .toList();
    }

    public StockProductDto getStockProductById(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        String mainImageUrl = productImageRepository.findByProductIdAndMainImageTrue(product.getId())
                .map(img -> "/api/public/images/products/" + product.getId() + "/" + img.getFileName())
                .orElse(null);

        return StockProductDto.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .price(product.getPrice())
                .stockQuantity(product.getStockQuantity() != null ? product.getStockQuantity() : 0)
                .active(product.getActive())
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .mainImageUrl(mainImageUrl)
                .build();
    }

    public List<StockMovementDto> getProductMovements(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        return stockMovementRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(stockMovementMapper::toDto)
                .toList();
    }

    @Transactional
    public StockMovementDto restock(Long productId, RestockRequest request) {
        if (request == null || request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BusinessException("La quantité ajoutée doit être strictement supérieure à 0");
        }

        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        int stockBefore = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
        int quantityChange = request.getQuantity();
        int stockAfter = stockBefore + quantityChange;

        product.setStockQuantity(stockAfter);
        productRepository.save(product);

        String reason = (request.getReason() != null && !request.getReason().trim().isEmpty())
                ? request.getReason().trim()
                : "Réception fournisseur";

        StockMovement movement = StockMovement.builder()
                .product(product)
                .type(StockMovementType.IN)
                .quantityChange(quantityChange)
                .stockBefore(stockBefore)
                .stockAfter(stockAfter)
                .reason(reason)
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        return stockMovementMapper.toDto(saved);
    }

    @Transactional
    public StockMovementDto adjust(Long productId, StockAdjustmentRequest request) {
        if (request == null) {
            throw new BusinessException("La requête d'ajustement est obligatoire");
        }
        if (request.getNewStock() == null || request.getNewStock() < 0) {
            throw new BusinessException("Le nouveau stock doit être supérieur ou égal à 0");
        }
        if (request.getReason() == null || request.getReason().trim().isEmpty()) {
            throw new BusinessException("Le motif d'ajustement est obligatoire");
        }

        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        int stockBefore = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
        int newStock = request.getNewStock();
        int quantityChange = newStock - stockBefore;

        product.setStockQuantity(newStock);
        productRepository.save(product);

        StockMovement movement = StockMovement.builder()
                .product(product)
                .type(StockMovementType.ADJUSTMENT)
                .quantityChange(quantityChange)
                .stockBefore(stockBefore)
                .stockAfter(newStock)
                .reason(request.getReason().trim())
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        return stockMovementMapper.toDto(saved);
    }

    @Transactional
    public void createInitialMovement(Product product, int initialStock) {
        if (product == null || initialStock <= 0) {
            return;
        }

        StockMovement movement = StockMovement.builder()
                .product(product)
                .type(StockMovementType.INITIAL)
                .quantityChange(initialStock)
                .stockBefore(0)
                .stockAfter(initialStock)
                .reason("Stock initial")
                .build();

        stockMovementRepository.save(movement);
    }

    @Transactional
    public void recordOrderDeliveryMovement(Product product, Order order, int quantityDeducted, int stockBefore, int stockAfter) {
        if (product == null || quantityDeducted <= 0) {
            return;
        }

        String orderRef = (order != null && order.getId() != null)
                ? String.format("CMD-%04d", order.getId())
                : "CMD";

        StockMovement movement = StockMovement.builder()
                .product(product)
                .type(StockMovementType.OUT)
                .quantityChange(-quantityDeducted)
                .stockBefore(stockBefore)
                .stockAfter(stockAfter)
                .order(order)
                .orderReference(orderRef)
                .reason("Livraison commande " + orderRef)
                .build();

        stockMovementRepository.save(movement);
    }

    @Transactional
    public void recordOrderOutMovement(Product product, Order order, int quantityDeducted, int stockBefore, int stockAfter) {
        recordOrderDeliveryMovement(product, order, quantityDeducted, stockBefore, stockAfter);
    }

    public boolean hasMovements(Long productId) {
        return stockMovementRepository.existsByProductId(productId);
    }

    public boolean hasOrderOutMovement(Long orderId) {
        if (orderId == null) {
            return false;
        }
        return stockMovementRepository.existsByOrderIdAndType(orderId, StockMovementType.OUT);
    }
}
