package com.ecommerce.product.service;

import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.product.dto.ProductCatalogDto;
import com.ecommerce.product.dto.ProductDto;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.mapper.ProductMapper;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.productimage.dto.ProductImagePublicDto;
import com.ecommerce.productimage.entity.ProductImage;
import com.ecommerce.productimage.repository.ProductImageRepository;
import com.ecommerce.stock.service.StockService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;
    private final ProductImageRepository productImageRepository;
    private final StockService stockService;

    @Transactional
    public ProductDto create(ProductDto dto) {
        if (dto == null || dto.getName() == null || dto.getName().trim().isEmpty()) {
            throw new BusinessException("Product name is required");
        }

        if (dto.getPrice() == null || dto.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Product price must be greater than or equal to 0");
        }

        if (dto.getCategoryId() == null) {
            throw new BusinessException("Category ID is required");
        }

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", dto.getCategoryId()));

        String trimmedName = dto.getName().trim();
        String slug = generateSlug(trimmedName);

        if (productRepository.existsBySlugIgnoreCase(slug)) {
            throw new BusinessException(String.format("A product with slug '%s' already exists", slug));
        }

        Product product = productMapper.toEntity(dto);
        product.setName(trimmedName);
        product.setSlug(slug);
        product.setCategory(category);
        if (dto.getActive() == null) {
            product.setActive(true);
        }

        if (dto.getStockQuantity() == null) {
            product.setStockQuantity(0);
        } else if (dto.getStockQuantity() < 0) {
            throw new BusinessException("Stock quantity must be greater than or equal to 0");
        } else {
            product.setStockQuantity(dto.getStockQuantity());
        }

        Product saved = productRepository.save(product);
        if (saved.getStockQuantity() != null && saved.getStockQuantity() > 0) {
            stockService.createInitialMovement(saved, saved.getStockQuantity());
        }
        return productMapper.toDto(saved);
    }

    @Transactional
    public ProductDto update(Long id, ProductDto dto) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        if (dto == null || dto.getName() == null || dto.getName().trim().isEmpty()) {
            throw new BusinessException("Product name is required");
        }

        if (dto.getPrice() == null || dto.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Product price must be greater than or equal to 0");
        }

        if (dto.getCategoryId() == null) {
            throw new BusinessException("Category ID is required");
        }

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", dto.getCategoryId()));

        String newName = dto.getName().trim();
        boolean nameChanged = !product.getName().equals(newName);

        if (nameChanged) {
            String newSlug = generateSlug(newName);

            if (!newSlug.equalsIgnoreCase(product.getSlug())) {
                if (productRepository.existsBySlugIgnoreCaseAndIdNot(newSlug, id)) {
                    throw new BusinessException(String.format("A product with slug '%s' already exists", newSlug));
                }
                product.setSlug(newSlug);
            }

            product.setName(newName);
        }

        product.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        product.setPrice(dto.getPrice());
        product.setCategory(category);

        if (dto.getActive() != null) {
            product.setActive(dto.getActive());
        }

        // Stock quantity cannot be directly modified via product update.
        // It is managed exclusively through StockService movements.

        Product updated = productRepository.save(product);
        return productMapper.toDto(updated);
    }

    public ProductDto findById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));
        return productMapper.toDto(product);
    }

    public List<ProductDto> findAll() {
        return productRepository.findAll().stream()
                .map(productMapper::toDto)
                .toList();
    }

    public List<ProductCatalogDto> findPublicCatalog(Long categoryId) {
        List<Product> products = (categoryId != null)
                ? productRepository.findByCategoryIdAndActiveTrueAndCategoryActiveTrueOrderByCreatedAtDesc(categoryId)
                : productRepository.findByActiveTrueAndCategoryActiveTrueOrderByCreatedAtDesc();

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
                .map(p -> ProductCatalogDto.builder()
                        .id(p.getId())
                        .name(p.getName())
                        .slug(p.getSlug())
                        .description(p.getDescription())
                        .price(p.getPrice())
                        .stockQuantity(p.getStockQuantity() != null ? p.getStockQuantity() : 0)
                        .active(p.getActive())
                        .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                        .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                        .categorySlug(p.getCategory() != null ? p.getCategory().getSlug() : null)
                        .mainImageUrl(mainImageMap.get(p.getId()))
                        .createdAt(p.getCreatedAt())
                        .build())
                .toList();
    }

    public ProductCatalogDto findPublicBySlug(String slug) {
        Product p = productRepository.findBySlugIgnoreCaseAndActiveTrueAndCategoryActiveTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "slug", slug));

        String mainImageUrl = productImageRepository.findByProductIdAndMainImageTrue(p.getId())
                .map(img -> "/api/public/images/products/" + p.getId() + "/" + img.getFileName())
                .orElse(null);

        return ProductCatalogDto.builder()
                .id(p.getId())
                .name(p.getName())
                .slug(p.getSlug())
                .description(p.getDescription())
                .price(p.getPrice())
                .stockQuantity(p.getStockQuantity() != null ? p.getStockQuantity() : 0)
                .active(p.getActive())
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .categorySlug(p.getCategory() != null ? p.getCategory().getSlug() : null)
                .mainImageUrl(mainImageUrl)
                .createdAt(p.getCreatedAt())
                .build();
    }

    public List<ProductImagePublicDto> findPublicImages(Long productId) {
        Product product = productRepository.findByIdAndActiveTrueAndCategoryActiveTrue(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        List<ProductImage> images = productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(product.getId());

        return images.stream()
                .map(img -> ProductImagePublicDto.builder()
                        .id(img.getId())
                        .url("/api/public/images/products/" + product.getId() + "/" + img.getFileName())
                        .mainImage(Boolean.TRUE.equals(img.getMainImage()))
                        .displayOrder(img.getDisplayOrder())
                        .build())
                .toList();
    }

    @Transactional
    public void delete(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));
        if (stockService.hasMovements(id)) {
            throw new BusinessException("Impossible de supprimer ce produit car il possède un historique de mouvements de stock");
        }
        productRepository.delete(product);
    }

    public static String generateSlug(String input) {
        if (input == null || input.trim().isEmpty()) {
            throw new BusinessException("Product name cannot be empty for slug generation");
        }

        String normalized = Normalizer.normalize(input.trim(), Normalizer.Form.NFD);
        String withoutAccents = Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("");
        String slug = withoutAccents.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");

        if (slug.isEmpty()) {
            throw new BusinessException("Product name must contain valid alphanumeric characters to generate a slug");
        }

        return slug;
    }
}
