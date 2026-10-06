import { Injectable, inject } from '@angular/core';
import { CartItem } from '../models/cart-item.model';
import { CartStore } from '../store/cart.store';

/**
 * Backwards-compatibility bridge delegating to CartStore.
 * In accordance with Phase 4 architecture, application state belongs to CartStore.
 */
@Injectable({
    providedIn: 'root'
})
export class CartService {
    private readonly cartStore = inject(CartStore);

    readonly items = this.cartStore.items;
    readonly totalItems = this.cartStore.totalItems;
    readonly subtotal = this.cartStore.subtotal;
    readonly formattedSubtotal = this.cartStore.formattedSubtotal;
    readonly isEmpty = this.cartStore.isEmpty;

    addItem(item: Omit<CartItem, 'quantity'> & { quantity?: number }): boolean {
        return this.cartStore.addItem(item);
    }

    increaseQuantity(productId: number): boolean {
        return this.cartStore.increaseQuantity(productId);
    }

    decreaseQuantity(productId: number): boolean {
        return this.cartStore.decreaseQuantity(productId);
    }

    removeItem(productId: number): void {
        this.cartStore.removeItem(productId);
    }

    clearCart(notify = true): void {
        this.cartStore.clearCart(notify);
    }

    isInCart(productId: number): boolean {
        return this.cartStore.isInCart(productId);
    }

    getItem(productId: number): CartItem | undefined {
        return this.cartStore.getItem(productId);
    }

    formatPrice(amount: number): string {
        return this.cartStore.formatPrice(amount);
    }
}
