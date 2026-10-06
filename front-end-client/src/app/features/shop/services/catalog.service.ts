import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { CatalogProduct } from '../models/catalog-product.model';
import { Category } from '../models/category.model';

import { ApiResponse } from '@/app/core/models/api-response.model';
import { resolveMediaUrl } from '@/app/shared/pipes/media-url.pipe';

export type { ApiResponse };

@Injectable({
    providedIn: 'root'
})
export class CatalogService extends BaseApiService {

    getCategories(): Observable<ApiResponse<Category[]>> {
        return this.get<ApiResponse<Category[]>>('/public/categories');
    }

    getProducts(categoryId?: number): Observable<ApiResponse<CatalogProduct[]>> {
        const params: Record<string, any> = {};
        if (categoryId !== undefined && categoryId !== null) {
            params['categoryId'] = categoryId;
        }
        return this.get<ApiResponse<CatalogProduct[]>>('/public/products', params);
    }

    getProductBySlug(slug: string): Observable<ApiResponse<CatalogProduct>> {
        return this.get<ApiResponse<CatalogProduct>>(`/public/products/slug/${slug}`);
    }

    getImageUrl(relativePathOrUrl: string | null | undefined): string {
        return resolveMediaUrl(relativePathOrUrl, this.baseUrl);
    }
}
