import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { ProductImage } from '../models/product-image.model';

@Injectable({
    providedIn: 'root'
})
export class ProductImageService extends BaseApiService {
    private readonly endpoint = '/admin/products';

    getByProduct(productId: number): Observable<ApiResponse<ProductImage[]>> {
        return this.get<ApiResponse<ProductImage[]>>(`${this.endpoint}/${productId}/images`);
    }

    upload(productId: number, file: File): Observable<ApiResponse<ProductImage>> {
        const formData = new FormData();
        formData.append('file', file);
        return this.post<ApiResponse<ProductImage>>(`${this.endpoint}/${productId}/images`, formData);
    }

    setMainImage(productId: number, imageId: number): Observable<ApiResponse<ProductImage>> {
        return this.put<ApiResponse<ProductImage>>(`${this.endpoint}/${productId}/images/${imageId}/main`);
    }

    moveUp(productId: number, imageId: number): Observable<ApiResponse<ProductImage[]>> {
        return this.put<ApiResponse<ProductImage[]>>(`${this.endpoint}/${productId}/images/${imageId}/move-up`);
    }

    moveDown(productId: number, imageId: number): Observable<ApiResponse<ProductImage[]>> {
        return this.put<ApiResponse<ProductImage[]>>(`${this.endpoint}/${productId}/images/${imageId}/move-down`);
    }

    deleteImage(productId: number, imageId: number): Observable<ApiResponse<void>> {
        return this.httpDelete<ApiResponse<void>>(`${this.endpoint}/${productId}/images/${imageId}`);
    }

    getImageUrl(relativePathOrUrl: string): string {
        if (!relativePathOrUrl) {
            return '';
        }
        if (relativePathOrUrl.startsWith('http://') || relativePathOrUrl.startsWith('https://')) {
            return relativePathOrUrl;
        }
        const backendOrigin = this.baseUrl.replace(/\/api\/?$/, '');
        const cleanPath = relativePathOrUrl.startsWith('/') ? relativePathOrUrl : `/${relativePathOrUrl}`;
        return `${backendOrigin}${cleanPath}`;
    }
}
