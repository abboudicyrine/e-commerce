import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { Product } from '../models/product.model';

@Injectable({
    providedIn: 'root'
})
export class ProductService extends BaseApiService {
    private readonly endpoint = '/admin/products';

    getAll(): Observable<ApiResponse<Product[]>> {
        return this.get<ApiResponse<Product[]>>(this.endpoint);
    }

    getById(id: number): Observable<ApiResponse<Product>> {
        return this.get<ApiResponse<Product>>(`${this.endpoint}/${id}`);
    }

    create(product: Partial<Product>): Observable<ApiResponse<Product>> {
        return this.post<ApiResponse<Product>>(this.endpoint, product);
    }

    update(id: number, product: Partial<Product>): Observable<ApiResponse<Product>> {
        return this.put<ApiResponse<Product>>(`${this.endpoint}/${id}`, product);
    }

    delete(id: number): Observable<ApiResponse<void>> {
        return this.httpDelete<ApiResponse<void>>(`${this.endpoint}/${id}`);
    }
}
