import { Injectable, computed, inject, signal } from '@angular/core';
import { ProductDetailService } from '../services/product-detail.service';
import { CatalogProduct } from '@/app/features/shop/models/catalog-product.model';
import { ProductImage } from '../models/product-image.model';
import { formatMoney } from '@/app/shared/pipes/money-format.pipe';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing the product detail page state.
 * Follows the ONAS Angular 21 Signal Store pattern.
 */
@Injectable({
    providedIn: 'root'
})
export class ProductDetailStore {
    private readonly productService = inject(ProductDetailService);

    // Private writable state
    private readonly _product = signal<CatalogProduct | null>(null);
    private readonly _images = signal<ProductImage[]>([]);
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly product = this._product.asReadonly();
    readonly images = this._images.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly hasError = computed<boolean>(() => !!this._error());
    readonly isAvailable = computed<boolean>(() => (this._product()?.stockQuantity ?? 0) > 0);
    readonly formattedPrice = computed<string>(() => formatMoney(this._product()?.price));

    /**
     * Loads product by slug and cascades loading its gallery images.
     */
    loadProduct(slug: string): void {
        this._loading.set(true);
        this._error.set(null);
        this._product.set(null);
        this._images.set([]);

        this.productService.getProductBySlug(slug).subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    const prod = res.data;
                    this._product.set(prod);

                    // Cascade load gallery images
                    this.productService.getProductImages(prod.id)
                        .pipe(finalize(() => this._loading.set(false)))
                        .subscribe({
                            next: (imgRes) => {
                                if (imgRes.success && imgRes.data) {
                                    this._images.set(imgRes.data);
                                }
                            },
                            error: () => {
                                // If images fail, product is still displayed
                            }
                        });
                } else {
                    this._error.set('Produit non trouvé');
                    this._loading.set(false);
                }
            },
            error: (err) => {
                const msg = err?.error?.message || 'Impossible de charger le produit';
                this._error.set(msg);
                this._loading.set(false);
            }
        });
    }

    /**
     * Resets the store state.
     */
    reset(): void {
        this._product.set(null);
        this._images.set([]);
        this._loading.set(false);
        this._error.set(null);
    }
}
