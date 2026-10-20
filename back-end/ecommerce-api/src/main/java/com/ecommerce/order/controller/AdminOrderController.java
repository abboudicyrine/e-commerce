package com.ecommerce.order.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.order.dto.OrderDto;
import com.ecommerce.order.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderDto>>> findAll() {
        return ResponseEntity.ok(ApiResponse.success(orderService.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(orderService.findById(id)));
    }

    @PutMapping("/{id}/confirm")
    public ResponseEntity<ApiResponse<OrderDto>> confirm(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Order confirmed successfully", orderService.confirm(id)));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderDto>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Order cancelled successfully", orderService.cancel(id)));
    }

    @RequestMapping(value = "/{id}/deliver", method = {RequestMethod.POST, RequestMethod.PUT})
    public ResponseEntity<ApiResponse<OrderDto>> deliver(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Order delivered successfully", orderService.deliver(id)));
    }
}
