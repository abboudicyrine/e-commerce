import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { Category } from '../models/category.model';

@Injectable({
    providedIn: 'root'
})
export class CategoryService extends BaseApiService {
    private readonly endpoint = '/admin/categories';

    getAll(): Observable<ApiResponse<Category[]>> {
        return this.get<ApiResponse<Category[]>>(this.endpoint);
    }

    getById(id: number): Observable<ApiResponse<Category>> {
        return this.get<ApiResponse<Category>>(`${this.endpoint}/${id}`);
    }

    create(category: Partial<Category>): Observable<ApiResponse<Category>> {
        return this.post<ApiResponse<Category>>(this.endpoint, category);
    }

    update(id: number, category: Partial<Category>): Observable<ApiResponse<Category>> {
        return this.put<ApiResponse<Category>>(`${this.endpoint}/${id}`, category);
    }

    delete(id: number): Observable<ApiResponse<void>> {
        return this.httpDelete<ApiResponse<void>>(`${this.endpoint}/${id}`);
    }
}
