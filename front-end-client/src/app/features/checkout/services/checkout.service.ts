import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { CreateOrderRequest, OrderDto } from '../models/checkout.model';
import { ApiResponse } from '@/app/core/models/api-response.model';

@Injectable({
    providedIn: 'root'
})
export class CheckoutService extends BaseApiService {

    createOrder(request: CreateOrderRequest): Observable<ApiResponse<OrderDto>> {
        return this.post<ApiResponse<OrderDto>>('/public/orders', request);
    }
}
