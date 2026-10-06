import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';
import { CartStore } from './store/cart.store';
import { CartItem } from './models/cart-item.model';
import { CatalogService } from '@/app/features/shop/services/catalog.service';
import { ConfirmationService } from 'primeng/api';

@Component({
    selector: 'app-cart',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, EmptyStateComponent, MoneyFormatPipe, MediaUrlPipe],
    templateUrl: './cart.component.html',
    styleUrl: './cart.component.scss'
})
export class CartComponent {
    readonly cartStore = inject(CartStore);
    // Backwards-compatible alias for template bindings
    readonly cartService = this.cartStore;

    private readonly catalogService = inject(CatalogService);
    private readonly confirmationService = inject(ConfirmationService);

    // Track failed images per productId
    private failedImages = new Set<number>();

    increaseQuantity(item: CartItem): void {
        this.cartStore.increaseQuantity(item.productId);
    }

    decreaseQuantity(item: CartItem): void {
        this.cartStore.decreaseQuantity(item.productId);
    }

    removeItem(item: CartItem): void {
        this.cartStore.removeItem(item.productId);
    }

    confirmClearCart(): void {
        this.confirmationService.confirm({
            message: "Êtes-vous sûr de vouloir vider l'intégralité de votre panier ?",
            header: 'Vider le panier',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Vider',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-danger p-button-sm',
            rejectButtonStyleClass: 'p-button-text p-button-secondary p-button-sm',
            accept: () => {
                this.cartStore.clearCart();
            }
        });
    }

    formatPrice(amount: number): string {
        return this.cartStore.formatPrice(amount);
    }

    getItemImageUrl(item: CartItem): string {
        return this.catalogService.getImageUrl(item.imageUrl);
    }

    hasValidImage(item: CartItem): boolean {
        return !!item.imageUrl && !this.failedImages.has(item.productId);
    }

    onImageError(item: CartItem): void {
        this.failedImages.add(item.productId);
    }
}
