package com.ecommerce.category.controller;

import com.ecommerce.category.dto.CategoryDto;
import com.ecommerce.category.service.CategoryService;
import com.ecommerce.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/categories")
@RequiredArgsConstructor
public class PublicCategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryDto>>> findActiveCategories() {
        List<CategoryDto> categories = categoryService.findActiveCategories();
        return ResponseEntity.ok(ApiResponse.success(categories));
    }
}
