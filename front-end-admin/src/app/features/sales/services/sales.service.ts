import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { Sale, SalesStats } from '../models/sale.model';

@Injectable({
    providedIn: 'root'
})
export class SalesService extends BaseApiService {
    private readonly endpoint = '/admin/sales';

    getSales(startDate?: string, endDate?: string): Observable<ApiResponse<Sale[]>> {
        const params: Record<string, string> = {};
        if (startDate) {
            params['startDate'] = startDate;
        }
        if (endDate) {
            params['endDate'] = endDate;
        }
        return this.get<ApiResponse<Sale[]>>(this.endpoint, params);
    }

    getStats(startDate?: string, endDate?: string): Observable<ApiResponse<SalesStats>> {
        const params: Record<string, string> = {};
        if (startDate) {
            params['startDate'] = startDate;
        }
        if (endDate) {
            params['endDate'] = endDate;
        }
        return this.get<ApiResponse<SalesStats>>(`${this.endpoint}/stats`, params);
    }
}
