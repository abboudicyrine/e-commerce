import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { ProductGalleryComponent } from './components/product-gallery/product-gallery.component';
import { ProductDetailService } from './services/product-detail.service';
import { CatalogProduct } from '@/app/features/shop/models/catalog-product.model';
import { ProductImage } from './models/product-image.model';
import { CartService } from '@/app/features/cart/services/cart.service';

@Component({
    selector: 'app-product-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        EmptyStateComponent,
        ProductGalleryComponent
    ],
    templateUrl: './product-detail.component.html',
    styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly productService = inject(ProductDetailService);
    private readonly cartService = inject(CartService);

    product = signal<CatalogProduct | null>(null);
    images = signal<ProductImage[]>([]);
    isLoading = signal<boolean>(true);
    hasError = signal<boolean>(false);

    // Quantity selector
    selectedQuantity = signal<number>(1);

    // Accordions
    openAccordions = signal<Set<string>>(new Set(['desc', 'delivery']));

    ngOnInit(): void {
        this.route.paramMap.subscribe((params) => {
            const slug = params.get('slug');
            if (slug) {
                this.loadProduct(slug);
            } else {
                this.hasError.set(true);
                this.isLoading.set(false);
            }
        });
    }

    loadProduct(slug: string): void {
        this.isLoading.set(true);
        this.hasError.set(false);
        this.selectedQuantity.set(1);

        this.productService.getProductBySlug(slug).subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    const prod = res.data;
                    this.product.set(prod);

                    this.productService.getProductImages(prod.id).subscribe({
                        next: (imgRes) => {
                            if (imgRes.success && imgRes.data) {
                                this.images.set(imgRes.data);
                            }
                            this.isLoading.set(false);
                        },
                        error: () => {
                            this.isLoading.set(false);
                        }
                    });
                } else {
                    this.hasError.set(true);
                    this.isLoading.set(false);
                }
            },
            error: () => {
                this.hasError.set(true);
                this.isLoading.set(false);
            }
        });
    }

    get isAvailable(): boolean {
        return (this.product()?.stockQuantity ?? 0) > 0;
    }

    get formattedPrice(): string {
        const val = this.product()?.price ?? 0;
        return (
            new Intl.NumberFormat('fr-TN', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3
            }).format(val) + ' DT'
        );
    }

    increaseQuantity(): void {
        const max = this.product()?.stockQuantity ?? 1;
        if (this.selectedQuantity() < max) {
            this.selectedQuantity.update((q) => q + 1);
        }
    }

    decreaseQuantity(): void {
        if (this.selectedQuantity() > 1) {
            this.selectedQuantity.update((q) => q - 1);
        }
    }

    toggleAccordion(section: string): void {
        this.openAccordions.update((set) => {
            const next = new Set(set);
            if (next.has(section)) {
                next.delete(section);
            } else {
                next.add(section);
            }
            return next;
        });
    }

    isAccordionOpen(section: string): boolean {
        return this.openAccordions().has(section);
    }

    addToCart(): void {
        const prod = this.product();
        if (!prod || !this.isAvailable) {
            return;
        }
        this.cartService.addItem({
            productId: prod.id,
            slug: prod.slug,
            name: prod.name,
            price: prod.price,
            imageUrl: prod.mainImageUrl ?? null,
            stockQuantity: prod.stockQuantity,
            categoryName: prod.categoryName,
            quantity: this.selectedQuantity()
        });
    }
}
