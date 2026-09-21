package com.ecommerce.category.service;

import com.ecommerce.category.dto.CategoryDto;
import com.ecommerce.category.entity.Category;
import com.ecommerce.category.mapper.CategoryMapper;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Spy
    private CategoryMapper categoryMapper = new CategoryMapper();

    @InjectMocks
    private CategoryService categoryService;

    private Category sampleCategory;
    private CategoryDto sampleDto;

    @BeforeEach
    void setUp() {
        sampleCategory = Category.builder()
                .id(1L)
                .name("Sacs à Main")
                .slug("sacs-a-main")
                .description("Collection de sacs à main")
                .active(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        sampleDto = CategoryDto.builder()
                .name("Sacs à Main")
                .description("Collection de sacs à main")
                .active(true)
                .build();
    }

    @Nested
    @DisplayName("Slug Generation Tests")
    class SlugGenerationTests {

        @Test
        @DisplayName("Should generate lowercase slug with hyphens")
        void shouldGenerateLowercaseSlugWithHyphens() {
            String slug = CategoryService.generateSlug("Portefeuilles Homme");
            assertEquals("portefeuilles-homme", slug);
        }

        @Test
        @DisplayName("Should normalize accents properly")
        void shouldNormalizeAccents() {
            assertEquals("sacs-a-main", CategoryService.generateSlug("Sacs à Main"));
            assertEquals("accessoires-femme", CategoryService.generateSlug("Accessoires Femme"));
            assertEquals("vetements-ete", CategoryService.generateSlug("Vêtements Été"));
            assertEquals("noel-creme-brulee", CategoryService.generateSlug("Noël & Crème Brûlée"));
        }

        @Test
        @DisplayName("Should normalize multiple spaces and trim")
        void shouldNormalizeMultipleSpaces() {
            String slug = CategoryService.generateSlug("   Sacs    de    Voyage   ");
            assertEquals("sacs-de-voyage", slug);
        }

        @Test
        @DisplayName("Should remove unnecessary special characters")
        void shouldRemoveSpecialCharacters() {
            String slug = CategoryService.generateSlug("Chaussures & Baskets #1 !? (Cuir)");
            assertEquals("chaussures-baskets-1-cuir", slug);
        }

        @Test
        @DisplayName("Should avoid consecutive hyphens and trim hyphens from ends")
        void shouldAvoidConsecutiveHyphensAndTrimEnds() {
            String slug = CategoryService.generateSlug("---Category---Test---");
            assertEquals("category-test", slug);
        }

        @Test
        @DisplayName("Should throw BusinessException when name is blank or invalid for slug")
        void shouldThrowWhenNameIsBlankOrInvalid() {
            assertThrows(BusinessException.class, () -> CategoryService.generateSlug("   "));
            assertThrows(BusinessException.class, () -> CategoryService.generateSlug("!@#$%^&*()"));
        }
    }

    @Nested
    @DisplayName("Create Category Tests")
    class CreateCategoryTests {

        @Test
        @DisplayName("Should create category successfully with auto-generated slug")
        void shouldCreateCategorySuccessfully() {
            when(categoryRepository.existsByNameIgnoreCase("Sacs à Main")).thenReturn(false);
            when(categoryRepository.existsBySlugIgnoreCase("sacs-a-main")).thenReturn(false);
            when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> {
                Category c = invocation.getArgument(0);
                c.setId(1L);
                c.setCreatedAt(LocalDateTime.now());
                return c;
            });

            CategoryDto created = categoryService.create(sampleDto);

            assertNotNull(created);
            assertEquals(1L, created.getId());
            assertEquals("Sacs à Main", created.getName());
            assertEquals("sacs-a-main", created.getSlug());
            assertTrue(created.getActive());
            verify(categoryRepository).save(any(Category.class));
        }

        @Test
        @DisplayName("Should default active to true when active is null")
        void shouldDefaultActiveToTrueWhenNull() {
            CategoryDto inputDto = CategoryDto.builder()
                    .name("Nouvelle Collection")
                    .active(null)
                    .build();

            when(categoryRepository.existsByNameIgnoreCase("Nouvelle Collection")).thenReturn(false);
            when(categoryRepository.existsBySlugIgnoreCase("nouvelle-collection")).thenReturn(false);
            when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> {
                Category c = invocation.getArgument(0);
                c.setId(2L);
                return c;
            });

            CategoryDto created = categoryService.create(inputDto);

            assertNotNull(created);
            assertTrue(created.getActive());
        }

        @Test
        @DisplayName("Should reject duplicate category name (case-insensitive)")
        void shouldRejectDuplicateNameOnCreate() {
            when(categoryRepository.existsByNameIgnoreCase("Sacs à Main")).thenReturn(true);

            BusinessException ex = assertThrows(BusinessException.class, () -> categoryService.create(sampleDto));
            assertTrue(ex.getMessage().contains("already exists"));
            verify(categoryRepository, never()).save(any());
        }

        @Test
        @DisplayName("Should reject duplicate generated slug")
        void shouldRejectDuplicateSlugOnCreate() {
            when(categoryRepository.existsByNameIgnoreCase("Sacs à Main")).thenReturn(false);
            when(categoryRepository.existsBySlugIgnoreCase("sacs-a-main")).thenReturn(true);

            BusinessException ex = assertThrows(BusinessException.class, () -> categoryService.create(sampleDto));
            assertTrue(ex.getMessage().contains("already exists"));
            verify(categoryRepository, never()).save(any());
        }

        @Test
        @DisplayName("Should throw BusinessException when name is null or blank on create")
        void shouldThrowWhenNameIsBlankOnCreate() {
            CategoryDto emptyDto = CategoryDto.builder().name("   ").build();
            assertThrows(BusinessException.class, () -> categoryService.create(emptyDto));
            assertThrows(BusinessException.class, () -> categoryService.create(null));
        }
    }

    @Nested
    @DisplayName("Find Category Tests")
    class FindCategoryTests {

        @Test
        @DisplayName("Should find category by ID")
        void shouldFindCategoryById() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));

            CategoryDto result = categoryService.findById(1L);

            assertNotNull(result);
            assertEquals(1L, result.getId());
            assertEquals("Sacs à Main", result.getName());
            assertEquals("sacs-a-main", result.getSlug());
        }

        @Test
        @DisplayName("Should throw ResourceNotFoundException when category not found by ID")
        void shouldThrowWhenCategoryNotFoundById() {
            when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> categoryService.findById(99L));
        }

        @Test
        @DisplayName("Should find all categories")
        void shouldFindAllCategories() {
            when(categoryRepository.findAll()).thenReturn(List.of(sampleCategory));

            List<CategoryDto> results = categoryService.findAll();

            assertEquals(1, results.size());
            assertEquals("Sacs à Main", results.get(0).getName());
        }
    }

    @Nested
    @DisplayName("Update Category Tests")
    class UpdateCategoryTests {

        @Test
        @DisplayName("Should regenerate slug when name changes")
        void shouldRegenerateSlugWhenNameChanges() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(categoryRepository.existsByNameIgnoreCaseAndIdNot("Sacs de Luxe", 1L)).thenReturn(false);
            when(categoryRepository.existsBySlugIgnoreCaseAndIdNot("sacs-de-luxe", 1L)).thenReturn(false);
            when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

            CategoryDto updateDto = CategoryDto.builder()
                    .name("Sacs de Luxe")
                    .description("Nouvelle description")
                    .active(false)
                    .build();

            CategoryDto updated = categoryService.update(1L, updateDto);

            assertNotNull(updated);
            assertEquals("Sacs de Luxe", updated.getName());
            assertEquals("sacs-de-luxe", updated.getSlug());
            assertEquals("Nouvelle description", updated.getDescription());
            assertFalse(updated.getActive());
        }

        @Test
        @DisplayName("Should preserve existing slug when name does not change")
        void shouldPreserveSlugWhenNameDoesNotChange() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

            CategoryDto updateDto = CategoryDto.builder()
                    .name("Sacs à Main")
                    .description("Description mise à jour")
                    .active(true)
                    .build();

            CategoryDto updated = categoryService.update(1L, updateDto);

            assertNotNull(updated);
            assertEquals("Sacs à Main", updated.getName());
            assertEquals("sacs-a-main", updated.getSlug());
            assertEquals("Description mise à jour", updated.getDescription());
            verify(categoryRepository, never()).existsByNameIgnoreCaseAndIdNot(anyString(), anyLong());
            verify(categoryRepository, never()).existsBySlugIgnoreCaseAndIdNot(anyString(), anyLong());
        }

        @Test
        @DisplayName("Should update category without considering itself as duplicate when only case changes")
        void shouldNotConsiderSelfAsDuplicateWhenCaseChanges() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(categoryRepository.existsByNameIgnoreCaseAndIdNot("sacs à main", 1L)).thenReturn(false);
            when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

            CategoryDto updateDto = CategoryDto.builder()
                    .name("sacs à main")
                    .build();

            CategoryDto updated = categoryService.update(1L, updateDto);

            assertEquals("sacs à main", updated.getName());
            assertEquals("sacs-a-main", updated.getSlug());
        }

        @Test
        @DisplayName("Should reject update if new name is already taken by another category")
        void shouldRejectDuplicateNameOnUpdate() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(categoryRepository.existsByNameIgnoreCaseAndIdNot("Autre Categorie", 1L)).thenReturn(true);

            CategoryDto updateDto = CategoryDto.builder().name("Autre Categorie").build();

            BusinessException ex = assertThrows(BusinessException.class, () -> categoryService.update(1L, updateDto));
            assertTrue(ex.getMessage().contains("already exists"));
        }

        @Test
        @DisplayName("Should reject update if new generated slug is already taken by another category")
        void shouldRejectDuplicateSlugOnUpdate() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));
            when(categoryRepository.existsByNameIgnoreCaseAndIdNot("Autre Nom", 1L)).thenReturn(false);
            when(categoryRepository.existsBySlugIgnoreCaseAndIdNot("autre-nom", 1L)).thenReturn(true);

            CategoryDto updateDto = CategoryDto.builder().name("Autre Nom").build();

            BusinessException ex = assertThrows(BusinessException.class, () -> categoryService.update(1L, updateDto));
            assertTrue(ex.getMessage().contains("already exists"));
        }

        @Test
        @DisplayName("Should throw ResourceNotFoundException when updating non-existent category")
        void shouldThrowWhenUpdatingNonExistentCategory() {
            when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

            CategoryDto updateDto = CategoryDto.builder().name("Nom").build();

            assertThrows(ResourceNotFoundException.class, () -> categoryService.update(99L, updateDto));
        }
    }

    @Nested
    @DisplayName("Delete Category Tests")
    class DeleteCategoryTests {

        @Test
        @DisplayName("Should delete existing category successfully")
        void shouldDeleteExistingCategory() {
            when(categoryRepository.findById(1L)).thenReturn(Optional.of(sampleCategory));

            categoryService.delete(1L);

            verify(categoryRepository).delete(sampleCategory);
        }

        @Test
        @DisplayName("Should throw ResourceNotFoundException when deleting non-existent category")
        void shouldThrowWhenDeletingNonExistentCategory() {
            when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

            assertThrows(ResourceNotFoundException.class, () -> categoryService.delete(99L));
            verify(categoryRepository, never()).delete(any());
        }
    }
}
