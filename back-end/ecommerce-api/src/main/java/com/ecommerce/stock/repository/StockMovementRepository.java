package com.ecommerce.stock.repository;

import com.ecommerce.stock.entity.StockMovement;
import com.ecommerce.stock.entity.StockMovementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    @Query("SELECT sm FROM StockMovement sm LEFT JOIN FETCH sm.order WHERE sm.product.id = :productId ORDER BY sm.createdAt DESC, sm.id DESC")
    List<StockMovement> findByProductIdOrderByCreatedAtDesc(@Param("productId") Long productId);

    boolean existsByProductId(Long productId);

    @Query("SELECT COUNT(sm) > 0 FROM StockMovement sm WHERE sm.order.id = :orderId AND sm.type = :type")
    boolean existsByOrderIdAndType(@Param("orderId") Long orderId, @Param("type") StockMovementType type);
}
