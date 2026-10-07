import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { ProductGalleryComponent } from './components/product-gallery/product-gallery.component';
import { ProductDetailStore } from './store/product-detail.store';
import { CartStore } from '@/app/features/cart/store/cart.store';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';

@Component({
    selector: 'app-product-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        EmptyStateComponent,
        ProductGalleryComponent,
        MoneyFormatPipe
    ],
    templateUrl: './product-detail.component.html',
    styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
    readonly store = inject(ProductDetailStore);
    private readonly cartStore = inject(CartStore);
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);

    // Readonly signals delegated from ProductDetailStore
    readonly product = this.store.product;
    readonly images = this.store.images;
    readonly isLoading = this.store.loading;
    readonly hasError = this.store.hasError;

    // Component-local UI state: Quantity selection & Accordions
    readonly selectedQuantity = signal<number>(1);
    readonly openAccordions = signal<Set<string>>(new Set(['desc', 'delivery']));

    get isAvailable(): boolean {
        return this.store.isAvailable();
    }

    get formattedPrice(): string {
        return this.store.formattedPrice();
    }

    ngOnInit(): void {
        this.route.paramMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params) => {
                const slug = params.get('slug');
                if (slug) {
                    this.selectedQuantity.set(1);
                    this.store.loadProduct(slug);
                } else {
                    this.store.reset();
                }
            });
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
        this.cartStore.addItem({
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
