package com.ecommerce.category.controller;

import com.ecommerce.category.dto.CategoryDto;
import com.ecommerce.category.service.CategoryService;
import com.ecommerce.common.exception.GlobalExceptionHandler;
import com.ecommerce.common.exception.ResourceNotFoundException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CategoryControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private CategoryController categoryController;

    private ObjectMapper objectMapper;
    private CategoryDto sampleDto;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(categoryController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        sampleDto = CategoryDto.builder()
                .id(1L)
                .name("Sacs à Main")
                .slug("sacs-a-main")
                .description("Collection de sacs à main")
                .active(true)
                .build();
    }

    @Test
    @DisplayName("POST /api/admin/categories should return 201 Created with ApiResponse")
    void shouldCreateCategoryAndReturn201() throws Exception {
        when(categoryService.create(any(CategoryDto.class))).thenReturn(sampleDto);

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sampleDto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Category created successfully"))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.name").value("Sacs à Main"))
                .andExpect(jsonPath("$.data.slug").value("sacs-a-main"));
    }

    @Test
    @DisplayName("POST /api/admin/categories with blank name should return 400 Bad Request")
    void shouldReturn400WhenNameIsBlank() throws Exception {
        CategoryDto invalidDto = CategoryDto.builder().name("").build();

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    @DisplayName("GET /api/admin/categories should return 200 OK with list of categories")
    void shouldReturnAllCategories() throws Exception {
        when(categoryService.findAll()).thenReturn(List.of(sampleDto));

        mockMvc.perform(get("/api/admin/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data[0].name").value("Sacs à Main"));
    }

    @Test
    @DisplayName("GET /api/admin/categories/{id} should return 200 OK when found")
    void shouldReturnCategoryById() throws Exception {
        when(categoryService.findById(1L)).thenReturn(sampleDto);

        mockMvc.perform(get("/api/admin/categories/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.name").value("Sacs à Main"));
    }

    @Test
    @DisplayName("GET /api/admin/categories/{id} should return 404 Not Found when non-existent")
    void shouldReturn404WhenCategoryNotFound() throws Exception {
        when(categoryService.findById(99L)).thenThrow(new ResourceNotFoundException("Category", "id", 99L));

        mockMvc.perform(get("/api/admin/categories/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Category not found with id: '99'"));
    }

    @Test
    @DisplayName("PUT /api/admin/categories/{id} should return 200 OK with updated category")
    void shouldUpdateCategoryAndReturn200() throws Exception {
        CategoryDto updateDto = CategoryDto.builder()
                .name("Sacs de Luxe")
                .description("Mise à jour")
                .active(true)
                .build();

        CategoryDto updatedDto = CategoryDto.builder()
                .id(1L)
                .name("Sacs de Luxe")
                .slug("sacs-de-luxe")
                .description("Mise à jour")
                .active(true)
                .build();

        when(categoryService.update(eq(1L), any(CategoryDto.class))).thenReturn(updatedDto);

        mockMvc.perform(put("/api/admin/categories/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Category updated successfully"))
                .andExpect(jsonPath("$.data.name").value("Sacs de Luxe"))
                .andExpect(jsonPath("$.data.slug").value("sacs-de-luxe"));
    }

    @Test
    @DisplayName("DELETE /api/admin/categories/{id} should return 200 OK with success message")
    void shouldDeleteCategoryAndReturn200() throws Exception {
        doNothing().when(categoryService).delete(1L);

        mockMvc.perform(delete("/api/admin/categories/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Category deleted successfully"));
    }
}
