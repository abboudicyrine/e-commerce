package com.ecommerce.sales.service;

import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.sales.dto.SaleDto;
import com.ecommerce.sales.dto.SalesStatsDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SalesService {

    private final OrderRepository orderRepository;

    public List<SaleDto> getSales(LocalDate startDate, LocalDate endDate) {
        List<Order> confirmedOrders = findConfirmedOrders(startDate, endDate).stream()
                .distinct()
                .toList();
        return confirmedOrders.stream()
                .map(this::toSaleDto)
                .toList();
    }

    public SalesStatsDto getStats(LocalDate startDate, LocalDate endDate) {
        List<Order> confirmedOrders = findConfirmedOrders(startDate, endDate).stream()
                .distinct()
                .toList();

        BigDecimal revenue = BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP);
        long salesCount = confirmedOrders.size();
        long itemsSold = 0;

        for (Order order : confirmedOrders) {
            if (order.getTotalAmount() != null) {
                revenue = revenue.add(order.getTotalAmount());
            }
            if (order.getItems() != null) {
                for (OrderItem item : order.getItems()) {
                    if (item.getQuantity() != null) {
                        itemsSold += item.getQuantity();
                    }
                }
            }
        }

        BigDecimal averageOrderValue = BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP);
        if (salesCount > 0) {
            averageOrderValue = revenue.divide(BigDecimal.valueOf(salesCount), 3, RoundingMode.HALF_UP);
        }

        return SalesStatsDto.builder()
                .revenue(revenue.setScale(3, RoundingMode.HALF_UP))
                .salesCount(salesCount)
                .itemsSold(itemsSold)
                .averageOrderValue(averageOrderValue)
                .build();
    }

    private List<Order> findConfirmedOrders(LocalDate startDate, LocalDate endDate) {
        LocalDateTime startDateTime = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDateTime = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;

        if (startDateTime != null && endDateTime != null) {
            return orderRepository.findConfirmedSalesBetween(startDateTime, endDateTime);
        } else if (startDateTime != null) {
            return orderRepository.findConfirmedSalesFrom(startDateTime);
        } else if (endDateTime != null) {
            return orderRepository.findConfirmedSalesTo(endDateTime);
        } else {
            return orderRepository.findAllConfirmedSales();
        }
    }

    public SaleDto toSaleDto(Order order) {
        if (order == null) {
            return null;
        }

        int year = order.getCreatedAt() != null ? order.getCreatedAt().getYear() : LocalDateTime.now().getYear();
        String reference = String.format("CMD-%d-%04d", year, order.getId());

        int totalQuantity = 0;
        if (order.getItems() != null) {
            for (OrderItem item : order.getItems()) {
                if (item.getQuantity() != null) {
                    totalQuantity += item.getQuantity();
                }
            }
        }

        BigDecimal total = order.getTotalAmount() != null
                ? order.getTotalAmount().setScale(3, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP);

        return SaleDto.builder()
                .id(order.getId())
                .reference(reference)
                .customerName(order.getCustomerName())
                .customerPhone(order.getCustomerPhone())
                .confirmedAt(order.getConfirmedAt())
                .createdAt(order.getCreatedAt())
                .totalQuantity(totalQuantity)
                .total(total)
                .status(OrderStatus.CONFIRMED)
                .build();
    }
}
