package com.ecommerce.productimage.service;

import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.common.storage.LocalFileStorageService;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.productimage.dto.ProductImageDto;
import com.ecommerce.productimage.entity.ProductImage;
import com.ecommerce.productimage.mapper.ProductImageMapper;
import com.ecommerce.productimage.repository.ProductImageRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductImageService {

    private static final Logger log = LoggerFactory.getLogger(ProductImageService.class);

    private final ProductImageRepository productImageRepository;
    private final ProductRepository productRepository;
    private final LocalFileStorageService localFileStorageService;
    private final ProductImageMapper productImageMapper;

    @Transactional
    public ProductImageDto upload(Long productId, MultipartFile file) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (file == null || file.isEmpty()) {
            throw new BusinessException("Image file cannot be empty");
        }

        long count = productImageRepository.countByProductId(productId);
        boolean isFirstImage = (count == 0);

        int displayOrder = productImageRepository.findFirstByProductIdOrderByDisplayOrderDescIdDesc(productId)
                .map(img -> img.getDisplayOrder() + 1)
                .orElse(1);

        String relativePath = localFileStorageService.storeProductImage(productId, file);
        String fileName = relativePath.substring(relativePath.lastIndexOf('/') + 1);

        ProductImage productImage = ProductImage.builder()
                .product(product)
                .fileName(fileName)
                .filePath(relativePath)
                .mainImage(isFirstImage)
                .displayOrder(displayOrder)
                .build();

        ProductImage saved;
        try {
            saved = productImageRepository.save(productImage);
        } catch (Exception e) {
            log.error("Failed to save ProductImage in database, rolling back stored file: {}", relativePath, e);
            localFileStorageService.delete(relativePath);
            throw e;
        }

        return productImageMapper.toDto(saved);
    }

    public List<ProductImageDto> findByProduct(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        return productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(productId)
                .stream()
                .map(productImageMapper::toDto)
                .toList();
    }

    @Transactional
    public ProductImageDto setMainImage(Long productId, Long imageId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        ProductImage targetImage = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductImage", "id", imageId));

        if (!targetImage.getProduct().getId().equals(productId)) {
            throw new BusinessException(String.format("Image with id %d does not belong to product %d", imageId, productId));
        }

        List<ProductImage> allImages = productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(productId);
        for (ProductImage img : allImages) {
            img.setMainImage(img.getId().equals(imageId));
        }

        productImageRepository.saveAll(allImages);
        return productImageMapper.toDto(targetImage);
    }

    @Transactional
    public void delete(Long productId, Long imageId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        ProductImage image = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductImage", "id", imageId));

        if (!image.getProduct().getId().equals(productId)) {
            throw new BusinessException(String.format("Image with id %d does not belong to product %d", imageId, productId));
        }

        boolean wasMain = Boolean.TRUE.equals(image.getMainImage());
        String filePath = image.getFilePath();

        productImageRepository.delete(image);
        productImageRepository.flush();

        localFileStorageService.delete(filePath);

        if (wasMain) {
            productImageRepository.findFirstByProductIdOrderByDisplayOrderAscIdAsc(productId)
                    .ifPresent(nextMain -> {
                        nextMain.setMainImage(true);
                        productImageRepository.save(nextMain);
                    });
        }
    }

    public Resource loadFile(Long productId, String fileName) {
        if (productId == null || fileName == null || fileName.trim().isEmpty()) {
            throw new BusinessException("Invalid product ID or file name");
        }
        String relativePath = "products/" + productId + "/" + fileName.trim();
        return localFileStorageService.load(relativePath);
    }

    @Transactional
    public List<ProductImageDto> moveUp(Long productId, Long imageId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        ProductImage targetImage = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductImage", "id", imageId));

        if (!targetImage.getProduct().getId().equals(productId)) {
            throw new BusinessException(String.format("Image with id %d does not belong to product %d", imageId, productId));
        }

        List<ProductImage> allImages = new java.util.ArrayList<>(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(productId));
        int index = -1;
        for (int i = 0; i < allImages.size(); i++) {
            if (allImages.get(i).getId().equals(imageId)) {
                index = i;
                break;
            }
        }

        if (index > 0) {
            ProductImage previous = allImages.get(index - 1);
            allImages.set(index - 1, targetImage);
            allImages.set(index, previous);

            for (int i = 0; i < allImages.size(); i++) {
                allImages.get(i).setDisplayOrder(i + 1);
            }

            productImageRepository.saveAll(allImages);
        }

        return allImages.stream()
                .map(productImageMapper::toDto)
                .toList();
    }

    @Transactional
    public List<ProductImageDto> moveDown(Long productId, Long imageId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }

        ProductImage targetImage = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductImage", "id", imageId));

        if (!targetImage.getProduct().getId().equals(productId)) {
            throw new BusinessException(String.format("Image with id %d does not belong to product %d", imageId, productId));
        }

        List<ProductImage> allImages = new java.util.ArrayList<>(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(productId));
        int index = -1;
        for (int i = 0; i < allImages.size(); i++) {
            if (allImages.get(i).getId().equals(imageId)) {
                index = i;
                break;
            }
        }

        if (index >= 0 && index < allImages.size() - 1) {
            ProductImage next = allImages.get(index + 1);
            allImages.set(index + 1, targetImage);
            allImages.set(index, next);

            for (int i = 0; i < allImages.size(); i++) {
                allImages.get(i).setDisplayOrder(i + 1);
            }

            productImageRepository.saveAll(allImages);
        }

        return allImages.stream()
                .map(productImageMapper::toDto)
                .toList();
    }

    public String getContentType(String fileName) {
        return localFileStorageService.determineContentType(fileName);
    }
}
