package com.ecommerce.productimage.repository;

import com.ecommerce.productimage.entity.ProductImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

    List<ProductImage> findByProductIdOrderByDisplayOrderAscIdAsc(Long productId);

    Optional<ProductImage> findByProductIdAndMainImageTrue(Long productId);

    List<ProductImage> findByMainImageTrueAndProductIdIn(List<Long> productIds);

    Optional<ProductImage> findFirstByProductIdOrderByDisplayOrderDescIdDesc(Long productId);

    Optional<ProductImage> findFirstByProductIdOrderByDisplayOrderAscIdAsc(Long productId);

    Optional<ProductImage> findByIdAndProductId(Long id, Long productId);

    long countByProductId(Long productId);
}
