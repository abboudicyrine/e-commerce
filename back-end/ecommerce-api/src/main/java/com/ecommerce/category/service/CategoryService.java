package com.ecommerce.category.service;

import com.ecommerce.category.dto.CategoryDto;
import com.ecommerce.category.entity.Category;
import com.ecommerce.category.mapper.CategoryMapper;
import com.ecommerce.category.repository.CategoryRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;

    @Transactional
    public CategoryDto create(CategoryDto dto) {
        if (dto == null || dto.getName() == null || dto.getName().trim().isEmpty()) {
            throw new BusinessException("Category name is required");
        }

        String trimmedName = dto.getName().trim();

        if (categoryRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new BusinessException(String.format("A category with name '%s' already exists", trimmedName));
        }

        String slug = generateSlug(trimmedName);

        if (categoryRepository.existsBySlugIgnoreCase(slug)) {
            throw new BusinessException(String.format("A category with slug '%s' already exists", slug));
        }

        Category category = categoryMapper.toEntity(dto);
        category.setName(trimmedName);
        category.setSlug(slug);
        if (dto.getActive() == null) {
            category.setActive(true);
        }

        Category saved = categoryRepository.save(category);
        return categoryMapper.toDto(saved);
    }

    @Transactional
    public CategoryDto update(Long id, CategoryDto dto) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        if (dto == null || dto.getName() == null || dto.getName().trim().isEmpty()) {
            throw new BusinessException("Category name is required");
        }

        String newName = dto.getName().trim();
        boolean nameChanged = !category.getName().equals(newName);

        if (nameChanged) {
            if (categoryRepository.existsByNameIgnoreCaseAndIdNot(newName, id)) {
                throw new BusinessException(String.format("A category with name '%s' already exists", newName));
            }

            String newSlug = generateSlug(newName);

            if (!newSlug.equalsIgnoreCase(category.getSlug())) {
                if (categoryRepository.existsBySlugIgnoreCaseAndIdNot(newSlug, id)) {
                    throw new BusinessException(String.format("A category with slug '%s' already exists", newSlug));
                }
                category.setSlug(newSlug);
            }

            category.setName(newName);
        }

        category.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);

        if (dto.getActive() != null) {
            category.setActive(dto.getActive());
        }

        Category updated = categoryRepository.save(category);
        return categoryMapper.toDto(updated);
    }

    public CategoryDto findById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));
        return categoryMapper.toDto(category);
    }

    public List<CategoryDto> findAll() {
        return categoryRepository.findAll().stream()
                .map(categoryMapper::toDto)
                .toList();
    }

    public List<CategoryDto> findActiveCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(categoryMapper::toDto)
                .toList();
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));
        categoryRepository.delete(category);
    }

    public static String generateSlug(String input) {
        if (input == null || input.trim().isEmpty()) {
            throw new BusinessException("Category name cannot be empty for slug generation");
        }

        String normalized = Normalizer.normalize(input.trim(), Normalizer.Form.NFD);
        String withoutAccents = Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("");
        String slug = withoutAccents.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");

        if (slug.isEmpty()) {
            throw new BusinessException("Category name must contain valid alphanumeric characters to generate a slug");
        }

        return slug;
    }
}
