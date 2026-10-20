import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { Order } from '../models/order.model';

@Injectable({
    providedIn: 'root'
})
export class OrderService extends BaseApiService {
    private readonly endpoint = '/admin/orders';

    getAll(): Observable<ApiResponse<Order[]>> {
        return this.get<ApiResponse<Order[]>>(this.endpoint);
    }

    getById(id: number): Observable<ApiResponse<Order>> {
        return this.get<ApiResponse<Order>>(`${this.endpoint}/${id}`);
    }

    confirm(id: number): Observable<ApiResponse<Order>> {
        return this.put<ApiResponse<Order>>(`${this.endpoint}/${id}/confirm`);
    }

    cancel(id: number): Observable<ApiResponse<Order>> {
        return this.put<ApiResponse<Order>>(`${this.endpoint}/${id}/cancel`);
    }

    deliver(id: number): Observable<ApiResponse<Order>> {
        return this.post<ApiResponse<Order>>(`${this.endpoint}/${id}/deliver`, {});
    }
}
