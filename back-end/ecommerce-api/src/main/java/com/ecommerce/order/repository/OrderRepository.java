package com.ecommerce.order.repository;

import com.ecommerce.order.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findAllByOrderByCreatedAtDesc();

    List<Order> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);

    @Query("SELECT o FROM Order o WHERE REPLACE(o.customerPhone, ' ', '') = REPLACE(:phone, ' ', '') ORDER BY o.createdAt DESC")
    List<Order> findByCustomerPhoneNormalizedOrderByCreatedAtDesc(@Param("phone") String phone);
}
