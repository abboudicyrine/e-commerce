import { Injectable, computed, inject, signal } from '@angular/core';
import { CheckoutService } from '../services/checkout.service';
import { CartStore } from '@/app/features/cart/store/cart.store';
import { CreateOrderRequest, OrderDto } from '../models/checkout.model';

/**
 * Signal-based Store managing checkout state and order submission.
 * Follows the ONAS Angular 21 Signal Store pattern.
 *
 * CRITICAL BUSINESS INVARIANT:
 * The cart is cleared ONLY AFTER the order creation HTTP request has successfully completed.
 * If the HTTP call fails, the cart MUST remain completely intact.
 */
@Injectable({
    providedIn: 'root'
})
export class CheckoutStore {
    private readonly checkoutService = inject(CheckoutService);
    private readonly cartStore = inject(CartStore);

    // Private writable state
    private readonly _submitting = signal<boolean>(false);
    private readonly _confirmedOrder = signal<OrderDto | null>(null);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly submitting = this._submitting.asReadonly();
    readonly confirmedOrder = this._confirmedOrder.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly hasConfirmedOrder = computed<boolean>(() => !!this._confirmedOrder());

    /**
     * Submits customer order to backend.
     * Guarantees that the cart is NEVER cleared before or during request execution,
     * and NEVER on error. Cart is purged ONLY upon HTTP 200/201 success.
     */
    submitOrder(request: CreateOrderRequest, onSuccess?: (order: OrderDto) => void): void {
        if (this._submitting()) {
            return;
        }

        this._submitting.set(true);
        this._error.set(null);

        this.checkoutService.createOrder(request).subscribe({
            next: (res) => {
                this._submitting.set(false);
                if (res.data) {
                    this._confirmedOrder.set(res.data);
                    // CRITICAL INVARIANT: Purge cart only after HTTP success
                    this.cartStore.clearCart(false);
                    onSuccess?.(res.data);
                } else {
                    this._error.set('Données de commande invalides reçues du serveur.');
                }
            },
            error: (err) => {
                // CRITICAL INVARIANT: Cart remains 100% untouched on failure
                this._submitting.set(false);
                const errorMsg = err?.error?.message || 'Erreur lors de la validation de votre commande.';
                this._error.set(errorMsg);
            }
        });
    }

    /**
     * Resets store state for a new checkout session.
     */
    reset(): void {
        this._submitting.set(false);
        this._confirmedOrder.set(null);
        this._error.set(null);
    }
}
