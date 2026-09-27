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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductImageServiceTest {

    @Mock
    private ProductImageRepository productImageRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private LocalFileStorageService localFileStorageService;

    @Spy
    private ProductImageMapper productImageMapper = new ProductImageMapper();

    @InjectMocks
    private ProductImageService productImageService;

    private Product sampleProduct;
    private Product otherProduct;
    private MockMultipartFile validFile;

    @BeforeEach
    void setUp() {
        sampleProduct = Product.builder()
                .id(1L)
                .name("Portefeuille Homme Classique")
                .slug("portefeuille-homme-classique")
                .price(new BigDecimal("89.900"))
                .active(true)
                .build();

        otherProduct = Product.builder()
                .id(2L)
                .name("Autre Produit")
                .slug("autre-produit")
                .price(new BigDecimal("50.000"))
                .active(true)
                .build();

        validFile = new MockMultipartFile(
                "file",
                "wallet.jpg",
                "image/jpeg",
                "image-binary-data".getBytes()
        );
    }

    @Test
    @DisplayName("1. Upload first image successfully, 2. Becomes mainImage=true, 4. displayOrder starts at 1")
    void shouldUploadFirstImageAsMainImageWithDisplayOrderOne() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
        when(productImageRepository.countByProductId(1L)).thenReturn(0L);
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderDescIdDesc(1L)).thenReturn(Optional.empty());
        when(localFileStorageService.storeProductImage(1L, validFile)).thenReturn("products/1/uuid-1.jpg");
        when(productImageRepository.save(any(ProductImage.class))).thenAnswer(inv -> {
            ProductImage pi = inv.getArgument(0);
            pi.setId(10L);
            pi.setCreatedAt(LocalDateTime.now());
            return pi;
        });

        ProductImageDto result = productImageService.upload(1L, validFile);

        assertNotNull(result);
        assertEquals(10L, result.getId());
        assertEquals(1L, result.getProductId());
        assertEquals("uuid-1.jpg", result.getFileName());
        assertEquals("/api/public/images/products/1/uuid-1.jpg", result.getUrl());
        assertTrue(result.getMainImage());
        assertEquals(1, result.getDisplayOrder());
        verify(productImageRepository).save(any(ProductImage.class));
    }

    @Test
    @DisplayName("3. Second image becomes mainImage=false, 5. displayOrder increments to 2")
    void shouldUploadSecondImageAsNotMainWithIncrementedDisplayOrder() {
        ProductImage existingImage = ProductImage.builder()
                .id(10L)
                .product(sampleProduct)
                .fileName("uuid-1.jpg")
                .filePath("products/1/uuid-1.jpg")
                .mainImage(true)
                .displayOrder(1)
                .build();

        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
        when(productImageRepository.countByProductId(1L)).thenReturn(1L);
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderDescIdDesc(1L)).thenReturn(Optional.of(existingImage));
        when(localFileStorageService.storeProductImage(1L, validFile)).thenReturn("products/1/uuid-2.jpg");
        when(productImageRepository.save(any(ProductImage.class))).thenAnswer(inv -> {
            ProductImage pi = inv.getArgument(0);
            pi.setId(11L);
            return pi;
        });

        ProductImageDto result = productImageService.upload(1L, validFile);

        assertNotNull(result);
        assertFalse(result.getMainImage());
        assertEquals(2, result.getDisplayOrder());
    }

    @Test
    @DisplayName("6. Product non-existent on upload throws ResourceNotFoundException")
    void shouldThrowWhenProductDoesNotExistOnUpload() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productImageService.upload(99L, validFile));
        verify(localFileStorageService, never()).storeProductImage(any(), any());
    }

    @Test
    @DisplayName("7. Empty file on upload throws BusinessException")
    void shouldThrowWhenFileIsEmpty() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
        MockMultipartFile emptyFile = new MockMultipartFile("file", "empty.jpg", "image/jpeg", new byte[0]);

        assertThrows(BusinessException.class, () -> productImageService.upload(1L, emptyFile));
    }

    @Test
    @DisplayName("8. Unauthorized MIME type on upload throws BusinessException")
    void shouldThrowWhenMimeTypeNotAllowed() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
        when(productImageRepository.countByProductId(1L)).thenReturn(0L);
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderDescIdDesc(1L)).thenReturn(Optional.empty());
        when(localFileStorageService.storeProductImage(1L, validFile))
                .thenThrow(new BusinessException("Invalid image MIME type"));

        assertThrows(BusinessException.class, () -> productImageService.upload(1L, validFile));
    }

    @Test
    @DisplayName("9. File > 5 MB on upload throws BusinessException")
    void shouldThrowWhenFileExceedsFiveMegabytes() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
        when(productImageRepository.countByProductId(1L)).thenReturn(0L);
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderDescIdDesc(1L)).thenReturn(Optional.empty());
        when(localFileStorageService.storeProductImage(1L, validFile))
                .thenThrow(new BusinessException("File size exceeds maximum allowed limit of 5 MB"));

        assertThrows(BusinessException.class, () -> productImageService.upload(1L, validFile));
    }

    @Test
    @DisplayName("10. findByProduct returns images ordered by displayOrder ASC")
    void shouldReturnImagesOrderedByDisplayOrder() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").displayOrder(1).mainImage(true).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").displayOrder(2).mainImage(false).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        List<ProductImageDto> results = productImageService.findByProduct(1L);

        assertEquals(2, results.size());
        assertEquals(1, results.get(0).getDisplayOrder());
        assertEquals(2, results.get(1).getDisplayOrder());
    }

    @Test
    @DisplayName("11. setMainImage works, 12. previous main image becomes false")
    void shouldSetMainImageAndResetPreviousMain() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").mainImage(true).displayOrder(1).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").mainImage(false).displayOrder(2).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(11L)).thenReturn(Optional.of(img2));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        ProductImageDto result = productImageService.setMainImage(1L, 11L);

        assertTrue(result.getMainImage());
        assertFalse(img1.getMainImage());
        assertTrue(img2.getMainImage());
        verify(productImageRepository).saveAll(anyList());
    }

    @Test
    @DisplayName("13. imageId non-existent on setMainImage throws ResourceNotFoundException")
    void shouldThrowWhenImageNotFoundOnSetMain() {
        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productImageService.setMainImage(1L, 99L));
    }

    @Test
    @DisplayName("14. Image belonging to another Product on setMainImage throws BusinessException")
    void shouldThrowWhenImageBelongsToOtherProductOnSetMain() {
        ProductImage otherImage = ProductImage.builder().id(20L).product(otherProduct).fileName("f20.jpg").build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(20L)).thenReturn(Optional.of(otherImage));

        assertThrows(BusinessException.class, () -> productImageService.setMainImage(1L, 20L));
    }

    @Test
    @DisplayName("15. delete image removes metadata and 16. deletes physical file")
    void shouldDeleteImageAndPhysicalFile() {
        ProductImage img = ProductImage.builder()
                .id(10L)
                .product(sampleProduct)
                .fileName("f1.jpg")
                .filePath("products/1/f1.jpg")
                .mainImage(false)
                .build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(10L)).thenReturn(Optional.of(img));

        productImageService.delete(1L, 10L);

        verify(productImageRepository).delete(img);
        verify(localFileStorageService).delete("products/1/f1.jpg");
    }

    @Test
    @DisplayName("17. Deleting main image automatically picks new main image if others remain")
    void shouldPickNewMainImageWhenMainIsDeleted() {
        ProductImage mainImg = ProductImage.builder()
                .id(10L)
                .product(sampleProduct)
                .fileName("main.jpg")
                .filePath("products/1/main.jpg")
                .mainImage(true)
                .displayOrder(1)
                .build();

        ProductImage remainingImg = ProductImage.builder()
                .id(11L)
                .product(sampleProduct)
                .fileName("next.jpg")
                .filePath("products/1/next.jpg")
                .mainImage(false)
                .displayOrder(2)
                .build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(10L)).thenReturn(Optional.of(mainImg));
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(Optional.of(remainingImg));

        productImageService.delete(1L, 10L);

        verify(productImageRepository).delete(mainImg);
        verify(localFileStorageService).delete("products/1/main.jpg");
        assertTrue(remainingImg.getMainImage());
        verify(productImageRepository).save(remainingImg);
    }

    @Test
    @DisplayName("18. Deleting last remaining image produces no errors")
    void shouldDeleteLastImageWithoutError() {
        ProductImage lastImg = ProductImage.builder()
                .id(10L)
                .product(sampleProduct)
                .fileName("only.jpg")
                .filePath("products/1/only.jpg")
                .mainImage(true)
                .displayOrder(1)
                .build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(10L)).thenReturn(Optional.of(lastImg));
        when(productImageRepository.findFirstByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> productImageService.delete(1L, 10L));
        verify(productImageRepository).delete(lastImg);
        verify(localFileStorageService).delete("products/1/only.jpg");
        verify(productImageRepository, never()).save(any());
    }

    @Test
    @DisplayName("19. moveUp swaps target image with previous image and normalizes displayOrder")
    void shouldMoveUpImageAndSwapOrders() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").displayOrder(1).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").displayOrder(2).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(11L)).thenReturn(Optional.of(img2));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        List<ProductImageDto> result = productImageService.moveUp(1L, 11L);

        assertEquals(2, result.size());
        assertEquals(11L, result.get(0).getId());
        assertEquals(1, result.get(0).getDisplayOrder());
        assertEquals(10L, result.get(1).getId());
        assertEquals(2, result.get(1).getDisplayOrder());
        verify(productImageRepository).saveAll(anyList());
    }

    @Test
    @DisplayName("20. moveUp on first image is a no-op")
    void shouldNotMoveUpIfAlreadyFirst() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").displayOrder(1).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").displayOrder(2).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(10L)).thenReturn(Optional.of(img1));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        List<ProductImageDto> result = productImageService.moveUp(1L, 10L);

        assertEquals(2, result.size());
        assertEquals(10L, result.get(0).getId());
        assertEquals(11L, result.get(1).getId());
        verify(productImageRepository, never()).saveAll(anyList());
    }

    @Test
    @DisplayName("21. moveDown swaps target image with next image and normalizes displayOrder")
    void shouldMoveDownImageAndSwapOrders() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").displayOrder(1).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").displayOrder(2).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(10L)).thenReturn(Optional.of(img1));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        List<ProductImageDto> result = productImageService.moveDown(1L, 10L);

        assertEquals(2, result.size());
        assertEquals(11L, result.get(0).getId());
        assertEquals(1, result.get(0).getDisplayOrder());
        assertEquals(10L, result.get(1).getId());
        assertEquals(2, result.get(1).getDisplayOrder());
        verify(productImageRepository).saveAll(anyList());
    }

    @Test
    @DisplayName("22. moveDown on last image is a no-op")
    void shouldNotMoveDownIfAlreadyLast() {
        ProductImage img1 = ProductImage.builder().id(10L).product(sampleProduct).fileName("f1.jpg").displayOrder(1).build();
        ProductImage img2 = ProductImage.builder().id(11L).product(sampleProduct).fileName("f2.jpg").displayOrder(2).build();

        when(productRepository.existsById(1L)).thenReturn(true);
        when(productImageRepository.findById(11L)).thenReturn(Optional.of(img2));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAscIdAsc(1L)).thenReturn(List.of(img1, img2));

        List<ProductImageDto> result = productImageService.moveDown(1L, 11L);

        assertEquals(2, result.size());
        assertEquals(10L, result.get(0).getId());
        assertEquals(11L, result.get(1).getId());
        verify(productImageRepository, never()).saveAll(anyList());
    }
}
