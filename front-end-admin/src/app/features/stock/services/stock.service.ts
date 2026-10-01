import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { RestockRequest, StockAdjustmentRequest, StockMovement, StockProduct } from '../models/stock.model';

@Injectable({
    providedIn: 'root'
})
export class StockService extends BaseApiService {
    private readonly endpoint = '/admin/stock';

    getStockProducts(): Observable<ApiResponse<StockProduct[]>> {
        return this.get<ApiResponse<StockProduct[]>>(this.endpoint);
    }

    getStockProductById(productId: number): Observable<ApiResponse<StockProduct>> {
        return this.get<ApiResponse<StockProduct>>(`${this.endpoint}/${productId}`);
    }

    getProductMovements(productId: number): Observable<ApiResponse<StockMovement[]>> {
        return this.get<ApiResponse<StockMovement[]>>(`${this.endpoint}/${productId}/movements`);
    }

    restock(productId: number, request: RestockRequest): Observable<ApiResponse<StockMovement>> {
        return this.post<ApiResponse<StockMovement>>(`${this.endpoint}/${productId}/restock`, request);
    }

    adjust(productId: number, request: StockAdjustmentRequest): Observable<ApiResponse<StockMovement>> {
        return this.post<ApiResponse<StockMovement>>(`${this.endpoint}/${productId}/adjust`, request);
    }
}
