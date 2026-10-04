package com.ecommerce.order.repository;

import com.ecommerce.order.entity.Order;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findAllByOrderByCreatedAtDesc();

    List<Order> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);

    @Query("SELECT o FROM Order o WHERE REPLACE(o.customerPhone, ' ', '') = REPLACE(:phone, ' ', '') ORDER BY o.createdAt DESC")
    List<Order> findByCustomerPhoneNormalizedOrderByCreatedAtDesc(@Param("phone") String phone);

    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT DISTINCT o FROM Order o WHERE o.status = com.ecommerce.order.entity.OrderStatus.CONFIRMED " +
           "ORDER BY o.confirmedAt DESC, o.id DESC")
    List<Order> findAllConfirmedSales();

    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT DISTINCT o FROM Order o WHERE o.status = com.ecommerce.order.entity.OrderStatus.CONFIRMED " +
           "AND o.confirmedAt >= :startDateTime " +
           "AND o.confirmedAt < :endDateTime " +
           "ORDER BY o.confirmedAt DESC, o.id DESC")
    List<Order> findConfirmedSalesBetween(
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime
    );

    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT DISTINCT o FROM Order o WHERE o.status = com.ecommerce.order.entity.OrderStatus.CONFIRMED " +
           "AND o.confirmedAt >= :startDateTime " +
           "ORDER BY o.confirmedAt DESC, o.id DESC")
    List<Order> findConfirmedSalesFrom(
            @Param("startDateTime") LocalDateTime startDateTime
    );

    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT DISTINCT o FROM Order o WHERE o.status = com.ecommerce.order.entity.OrderStatus.CONFIRMED " +
           "AND o.confirmedAt < :endDateTime " +
           "ORDER BY o.confirmedAt DESC, o.id DESC")
    List<Order> findConfirmedSalesTo(
            @Param("endDateTime") LocalDateTime endDateTime
    );
}
