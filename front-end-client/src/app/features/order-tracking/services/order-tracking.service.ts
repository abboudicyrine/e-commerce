import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { OrderTracking } from '../models/order-tracking.model';
import { ApiResponse } from '@/app/features/shop/services/catalog.service';

@Injectable({
    providedIn: 'root'
})
export class OrderTrackingService extends BaseApiService {

    trackOrdersByPhone(phone: string): Observable<ApiResponse<OrderTracking[]>> {
        const cleanPhone = phone ? phone.trim().replace(/\s+/g, '') : '';
        return this.get<ApiResponse<OrderTracking[]>>('/public/orders/tracking', { phone: cleanPhone });
    }
}
