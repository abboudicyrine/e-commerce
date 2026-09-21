package com.ecommerce.product.service;

import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.product.dto.ProductDto;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.mapper.ProductMapper;
import com.ecommerce.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;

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

        if (dto.getStockQuantity() != null) {
            if (dto.getStockQuantity() < 0) {
                throw new BusinessException("Stock quantity must be greater than or equal to 0");
            }
            product.setStockQuantity(dto.getStockQuantity());
        }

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

    @Transactional
    public void delete(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));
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
