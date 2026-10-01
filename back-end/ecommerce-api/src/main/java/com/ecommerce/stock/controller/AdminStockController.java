package com.ecommerce.stock.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.stock.dto.RestockRequest;
import com.ecommerce.stock.dto.StockAdjustmentRequest;
import com.ecommerce.stock.dto.StockMovementDto;
import com.ecommerce.stock.dto.StockProductDto;
import com.ecommerce.stock.service.StockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/stock")
@RequiredArgsConstructor
public class AdminStockController {

    private final StockService stockService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<StockProductDto>>> getStockProducts() {
        List<StockProductDto> products = stockService.getStockProducts();
        return ResponseEntity.ok(ApiResponse.success("Stock products retrieved successfully", products));
    }

    @GetMapping("/{productId}")
    public ResponseEntity<ApiResponse<StockProductDto>> getStockProductById(@PathVariable Long productId) {
        StockProductDto product = stockService.getStockProductById(productId);
        return ResponseEntity.ok(ApiResponse.success("Stock product retrieved successfully", product));
    }

    @GetMapping("/{productId}/movements")
    public ResponseEntity<ApiResponse<List<StockMovementDto>>> getProductMovements(@PathVariable Long productId) {
        List<StockMovementDto> movements = stockService.getProductMovements(productId);
        return ResponseEntity.ok(ApiResponse.success("Stock movements retrieved successfully", movements));
    }

    @PostMapping("/{productId}/restock")
    public ResponseEntity<ApiResponse<StockMovementDto>> restock(
            @PathVariable Long productId,
            @Valid @RequestBody RestockRequest request
    ) {
        StockMovementDto movement = stockService.restock(productId, request);
        return ResponseEntity.ok(ApiResponse.success("Produit réapprovisionné avec succès", movement));
    }

    @PostMapping("/{productId}/adjust")
    public ResponseEntity<ApiResponse<StockMovementDto>> adjust(
            @PathVariable Long productId,
            @Valid @RequestBody StockAdjustmentRequest request
    ) {
        StockMovementDto movement = stockService.adjust(productId, request);
        return ResponseEntity.ok(ApiResponse.success("Stock ajusté avec succès", movement));
    }
}
