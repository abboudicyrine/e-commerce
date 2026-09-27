package com.ecommerce.product.service;

import com.ecommerce.category.entity.Category;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.ecommerce.product.dto.ProductDto;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.mapper.ProductMapper;
import com.ecommerce.product.repository.ProductRepository;
import com.ecommerce.productimage.repository.ProductImageRepository;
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
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductImageRepository productImageRepository;

    @Spy
    private ProductMapper productMapper = new ProductMapper();

    @InjectMocks
    private ProductService productService;

    private Category sampleCategory;
    private Category secondaryCategory;
    private Product sampleProduct;
    private ProductDto sampleDto;

    @BeforeEach
    void setUp() {
        sampleCategory = Category.builder()
                .id(1L)
                .name("Portefeuilles Homme")
                .slug("portefeuilles-homme")
                .active(true)
                .build();

        secondaryCategory = Category.builder()
                .id(2L)
                .name("Sacs à Main")
                .slug("sacs-a-main")
                .active(true)
                .build();

        sampleProduct = Product.builder()
                .id(1L)
                .name("Portefeuille Homme Classique")
                .slug("portefeuille-homme-classique")
                .description("Portefeuille élégant en cuir")
                .price(new BigDecimal("89.900"))
                .stockQuantity(12)
                .active(true)
                .category(sampleCategory)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        sampleDto = ProductDto.builder()
                .name("Portefeuille Homme Classique")
                .description("Portefeuille élégant en cuir")
                .price(new BigDecimal("89.900"))
                .stockQuantity(12)
                .active(true)
                .categoryId(1L)
                .build();
    }

    @Nested
    @DisplayName("Slug Generation & Normalization Tests")
    class SlugTests {

        @Test
        @DisplayName("3. Automatic slug generation from name")
        void shouldGenerateSlugAutomatically() {
            String slug = ProductService.generateSlug("Portefeuille Homme Classique");
            assertEquals("portefeuille-homme-classique", slug);
        }

        @Test
        @DisplayName("4. Slug normalization: lowercase, spaces, accents, special characters")
        void shouldNormalizeSlugProperly() {
            assertEquals("portefeuille", ProductService.generateSlug("PORTEFEUILLE"));
            assertEquals("sacs-de-voyage", ProductService.generateSlug("   Sacs    de   Voyage  "));
            assertEquals("sacs-a-main-ete", ProductService.generateSlug("Sacs à Main & Été"));
            assertEquals("produit-1-super-promo", ProductService.generateSlug("Produit #1 / (Super-Promo) !!"));
            assertEquals("ceinture-cuir", ProductService.generateSlug("---Ceinture---Cuir---"));
        }
    }

    @Nested
    @DisplayName("Create Product Tests")
    class CreateTests {

        @Test
        @DisplayName("1. Successful creation and 5. Correctly linked to Category")
        void shouldCreateProductSuccessfully() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("portefeuille-homme-classique")).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
                Product p = invocation.getArgument(0);
                p.setId(1L);
                p.setCreatedAt(LocalDateTime.now());
                p.setUpdatedAt(LocalDateTime.now());
                return p;
            });

            ProductDto created = productService.create(sampleDto);

            assertNotNull(created);
            assertEquals(1L, created.getId());
            assertEquals("Portefeuille Homme Classique", created.getName());
            assertEquals("portefeuille-homme-classique", created.getSlug());
            assertEquals(0, new BigDecimal("89.900").compareTo(created.getPrice()));
            assertEquals(1L, created.getCategoryId());
            assertEquals("Portefeuilles Homme", created.getCategoryName());
            assertTrue(created.getActive());
            verify(productRepository).save(any(Product.class));
        }

        @Test
        @DisplayName("2. Default active=true when active is null")
        void shouldDefaultActiveToTrueWhenNull() {
            ProductDto inputDto = ProductDto.builder()
                    .name("Portefeuille Minimaliste")
                    .price(new BigDecimal("49.000"))
                    .categoryId(1L)
                    .active(null)
                    .build();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("portefeuille-minimaliste")).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
                Product p = invocation.getArgument(0);
                p.setId(2L);
                return p;
            });

            ProductDto created = productService.create(inputDto);

            assertNotNull(created);
            assertTrue(created.getActive());
        }

        @Test
        @DisplayName("6. Non-existent Category on CREATE throws ResourceNotFoundException")
        void shouldThrowWhenCategoryDoesNotExistOnCreate() {
            when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

            ProductDto inputDto = ProductDto.builder()
                    .name("Produit Test")
                    .price(new BigDecimal("10.000"))
                    .categoryId(99L)
                    .build();

            assertThrows(ResourceNotFoundException.class, () -> productService.create(inputDto));
            verify(productRepository, never()).save(any());
        }

        @Test
        @DisplayName("7. Duplicate slug on CREATE throws BusinessException")
        void shouldThrowWhenSlugDuplicatedOnCreate() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("portefeuille-homme-classique")).thenReturn(true);

            assertThrows(BusinessException.class, () -> productService.create(sampleDto));
            verify(productRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("Find Product Tests")
    class FindTests {

        @Test
        @DisplayName("8. Retrieve Product by id")
        void shouldFindProductById() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));

            ProductDto result = productService.findById(1L);

            assertNotNull(result);
            assertEquals(1L, result.getId());
            assertEquals("Portefeuille Homme Classique", result.getName());
            assertEquals("portefeuille-homme-classique", result.getSlug());
            assertEquals(1L, result.getCategoryId());
            assertEquals("Portefeuilles Homme", result.getCategoryName());
        }

        @Test
        @DisplayName("9. Non-existent Product by id throws ResourceNotFoundException")
        void shouldThrowWhenProductNotFoundById() {
            when(productRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> productService.findById(99L));
        }

        @Test
        @DisplayName("10. Retrieve all products list")
        void shouldFindAllProducts() {
            when(productRepository.findAll()).thenReturn(List.of(sampleProduct));

            List<ProductDto> list = productService.findAll();

            assertEquals(1, list.size());
            assertEquals("Portefeuille Homme Classique", list.get(0).getName());
        }
    }

    @Nested
    @DisplayName("Update Product Tests")
    class UpdateTests {

        @Test
        @DisplayName("11. Modify name and 12. Regenerate slug when name changes")
        void shouldUpdateNameAndRegenerateSlug() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCaseAndIdNot("portefeuille-homme-luxe", 1L)).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Luxe")
                    .price(new BigDecimal("120.000"))
                    .categoryId(1L)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals("Portefeuille Homme Luxe", updated.getName());
            assertEquals("portefeuille-homme-luxe", updated.getSlug());
        }

        @Test
        @DisplayName("13. Preserve slug when name does not change")
        void shouldPreserveSlugWhenNameDoesNotChange() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .description("Description modifiée")
                    .price(new BigDecimal("95.000"))
                    .categoryId(1L)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals("Portefeuille Homme Classique", updated.getName());
            assertEquals("portefeuille-homme-classique", updated.getSlug());
            assertEquals("Description modifiée", updated.getDescription());
            verify(productRepository, never()).existsBySlugIgnoreCaseAndIdNot(anyString(), anyLong());
        }

        @Test
        @DisplayName("14. Change Category during update")
        void shouldChangeCategoryOnUpdate() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(2L)).thenReturn(Optional.of(secondaryCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(2L)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals(2L, updated.getCategoryId());
            assertEquals("Sacs à Main", updated.getCategoryName());
        }

        @Test
        @DisplayName("15. Category not found on UPDATE throws ResourceNotFoundException")
        void shouldThrowWhenCategoryDoesNotExistOnUpdate() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

            ProductDto updateDto = ProductDto.builder()
                    .name("Produit")
                    .price(new BigDecimal("50.000"))
                    .categoryId(99L)
                    .build();

            assertThrows(ResourceNotFoundException.class, () -> productService.update(1L, updateDto));
        }

        @Test
        @DisplayName("16. Product must not be considered its own duplicate during UPDATE")
        void shouldNotConsiderSelfAsDuplicateOnUpdate() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("portefeuille homme classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals("portefeuille homme classique", updated.getName());
            assertEquals("portefeuille-homme-classique", updated.getSlug());
        }

        @Test
        @DisplayName("17. Slug belonging to another Product during UPDATE throws BusinessException")
        void shouldThrowWhenSlugBelongsToAnotherProductOnUpdate() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCaseAndIdNot("autre-produit", 1L)).thenReturn(true);

            ProductDto updateDto = ProductDto.builder()
                    .name("Autre Produit")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .build();

            assertThrows(BusinessException.class, () -> productService.update(1L, updateDto));
        }

        @Test
        @DisplayName("18. Price modification")
        void shouldUpdatePriceCorrectly() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            BigDecimal newPrice = new BigDecimal("129.500");
            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(newPrice)
                    .categoryId(1L)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals(0, newPrice.compareTo(updated.getPrice()));
        }

        @Test
        @DisplayName("19. active=null during UPDATE preserves existing active value")
        void shouldPreserveExistingActiveValueWhenNullOnUpdate() {
            sampleProduct.setActive(false);

            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .active(null)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertFalse(updated.getActive());
        }
    }

    @Nested
    @DisplayName("Delete Product Tests")
    class DeleteTests {

        @Test
        @DisplayName("20. Successful deletion")
        void shouldDeleteProductSuccessfully() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));

            productService.delete(1L);

            verify(productRepository).delete(sampleProduct);
        }

        @Test
        @DisplayName("21. Deleting non-existent Product throws ResourceNotFoundException")
        void shouldThrowWhenDeletingNonExistentProduct() {
            when(productRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> productService.delete(99L));
            verify(productRepository, never()).delete(any());
        }
    }

    @Nested
    @DisplayName("Stock Management Tests")
    class StockTests {

        @Test
        @DisplayName("22. Create Product with stockQuantity provided")
        void shouldCreateProductWithStockQuantity() {
            ProductDto inputDto = ProductDto.builder()
                    .name("Ceinture Cuir")
                    .price(new BigDecimal("45.000"))
                    .categoryId(1L)
                    .stockQuantity(25)
                    .build();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("ceinture-cuir")).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
                Product p = invocation.getArgument(0);
                p.setId(10L);
                return p;
            });

            ProductDto created = productService.create(inputDto);

            assertNotNull(created);
            assertEquals(25, created.getStockQuantity());
        }

        @Test
        @DisplayName("23. Create Product with stockQuantity=null defaults to 0")
        void shouldDefaultStockQuantityToZeroWhenNullOnCreate() {
            ProductDto inputDto = ProductDto.builder()
                    .name("Ceinture Cuir")
                    .price(new BigDecimal("45.000"))
                    .categoryId(1L)
                    .stockQuantity(null)
                    .build();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("ceinture-cuir")).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
                Product p = invocation.getArgument(0);
                p.setId(10L);
                return p;
            });

            ProductDto created = productService.create(inputDto);

            assertNotNull(created);
            assertEquals(0, created.getStockQuantity());
        }

        @Test
        @DisplayName("24. Create Product with stockQuantity=0 is accepted")
        void shouldAcceptZeroStockQuantityOnCreate() {
            ProductDto inputDto = ProductDto.builder()
                    .name("Ceinture Cuir")
                    .price(new BigDecimal("45.000"))
                    .categoryId(1L)
                    .stockQuantity(0)
                    .build();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("ceinture-cuir")).thenReturn(false);
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
                Product p = invocation.getArgument(0);
                p.setId(10L);
                return p;
            });

            ProductDto created = productService.create(inputDto);

            assertNotNull(created);
            assertEquals(0, created.getStockQuantity());
        }

        @Test
        @DisplayName("25. Create Product with negative stockQuantity throws BusinessException")
        void shouldThrowWhenCreatingProductWithNegativeStockQuantity() {
            ProductDto inputDto = ProductDto.builder()
                    .name("Ceinture Cuir")
                    .price(new BigDecimal("45.000"))
                    .categoryId(1L)
                    .stockQuantity(-5)
                    .build();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.existsBySlugIgnoreCase("ceinture-cuir")).thenReturn(false);

            BusinessException ex = assertThrows(BusinessException.class, () -> productService.create(inputDto));
            assertTrue(ex.getMessage().contains("Stock quantity must be greater than or equal to 0"));
            verify(productRepository, never()).save(any(Product.class));
        }

        @Test
        @DisplayName("26. Update Product with new stockQuantity")
        void shouldUpdateStockQuantity() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .stockQuantity(50)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals(50, updated.getStockQuantity());
        }

        @Test
        @DisplayName("27. Update Product with stockQuantity=null preserves existing value")
        void shouldPreserveExistingStockQuantityWhenNullOnUpdate() {
            sampleProduct.setStockQuantity(12);

            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .stockQuantity(null)
                    .build();

            ProductDto updated = productService.update(1L, updateDto);

            assertEquals(12, updated.getStockQuantity());
        }

        @Test
        @DisplayName("28. Update Product with negative stockQuantity throws BusinessException")
        void shouldThrowWhenUpdatingProductWithNegativeStockQuantity() {
            when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));

            ProductDto updateDto = ProductDto.builder()
                    .name("Portefeuille Homme Classique")
                    .price(new BigDecimal("89.900"))
                    .categoryId(1L)
                    .stockQuantity(-10)
                    .build();

            BusinessException ex = assertThrows(BusinessException.class, () -> productService.update(1L, updateDto));
            assertTrue(ex.getMessage().contains("Stock quantity must be greater than or equal to 0"));
            verify(productRepository, never()).save(any(Product.class));
        }
    }
}
