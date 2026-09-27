package com.ecommerce.product.repository;

import com.ecommerce.product.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);

    List<Product> findByCategoryId(Long categoryId);

    List<Product> findByActiveTrue();

    List<Product> findByActiveTrueAndCategoryActiveTrueOrderByCreatedAtDesc();

    List<Product> findByCategoryIdAndActiveTrueAndCategoryActiveTrueOrderByCreatedAtDesc(Long categoryId);

    Optional<Product> findBySlugIgnoreCase(String slug);

    Optional<Product> findBySlugIgnoreCaseAndActiveTrueAndCategoryActiveTrue(String slug);

    Optional<Product> findByIdAndActiveTrueAndCategoryActiveTrue(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}
