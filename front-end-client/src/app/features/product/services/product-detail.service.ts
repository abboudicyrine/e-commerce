import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { CatalogProduct } from '@/app/features/shop/models/catalog-product.model';
import { ProductImage } from '../models/product-image.model';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { resolveMediaUrl } from '@/app/shared/pipes/media-url.pipe';

@Injectable({
    providedIn: 'root'
})
export class ProductDetailService extends BaseApiService {

    getProductBySlug(slug: string): Observable<ApiResponse<CatalogProduct>> {
        return this.get<ApiResponse<CatalogProduct>>(`/public/products/slug/${slug}`);
    }

    getProductImages(productId: number): Observable<ApiResponse<ProductImage[]>> {
        return this.get<ApiResponse<ProductImage[]>>(`/public/products/${productId}/images`);
    }

    getImageUrl(relativePathOrUrl: string | null | undefined): string {
        return resolveMediaUrl(relativePathOrUrl, this.baseUrl);
    }
}
