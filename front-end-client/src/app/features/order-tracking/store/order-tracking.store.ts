import { Injectable, computed, inject, signal } from '@angular/core';
import { OrderTrackingService } from '../services/order-tracking.service';
import { OrderTracking } from '../models/order-tracking.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing order tracking state by customer phone number.
 * Preserves the Maison M business model: guest tracking without requiring an account.
 */
@Injectable({
    providedIn: 'root'
})
export class OrderTrackingStore {
    private readonly trackingService = inject(OrderTrackingService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _loading = signal<boolean>(false);
    private readonly _hasSearched = signal<boolean>(false);
    private readonly _searchedPhone = signal<string>('');
    private readonly _orders = signal<OrderTracking[]>([]);
    private readonly _expandedOrderIds = signal<Set<number>>(new Set());
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly loading = this._loading.asReadonly();
    readonly hasSearched = this._hasSearched.asReadonly();
    readonly searchedPhone = this._searchedPhone.asReadonly();
    readonly orders = this._orders.asReadonly();
    readonly expandedOrderIds = this._expandedOrderIds.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly hasOrders = computed<boolean>(() => this._orders().length > 0);
    readonly isEmpty = computed<boolean>(() => this._hasSearched() && this._orders().length === 0);
    readonly orderCount = computed<number>(() => this._orders().length);

    /**
     * Searches orders associated with a guest phone number.
     * Preserves backend returned display ordering and single-order auto-expansion.
     */
    searchByPhone(phone: string): void {
        const cleanPhone = phone ? phone.trim().replace(/\s+/g, '') : '';
        if (!cleanPhone) {
            return;
        }

        this._loading.set(true);
        this._error.set(null);

        this.trackingService.trackOrdersByPhone(cleanPhone)
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (res) => {
                    const results = res.data || [];
                    this._orders.set(results);
                    this._hasSearched.set(true);
                    this._searchedPhone.set(cleanPhone);

                    // If exactly 1 order returned, expand it by default for instant view
                    if (results.length === 1) {
                        this._expandedOrderIds.set(new Set([results[0].id]));
                    } else {
                        this._expandedOrderIds.set(new Set());
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Impossible de rechercher vos commandes pour le moment.';
                    this._error.set(msg);
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Toggles the accordion expansion state of an order card.
     */
    toggleOrderDetails(orderId: number): void {
        const currentSet = new Set(this._expandedOrderIds());
        if (currentSet.has(orderId)) {
            currentSet.delete(orderId);
        } else {
            currentSet.add(orderId);
        }
        this._expandedOrderIds.set(currentSet);
    }

    /**
     * Checks if an order card is currently expanded.
     */
    isOrderExpanded(orderId: number): boolean {
        return this._expandedOrderIds().has(orderId);
    }

    /**
     * Resets tracking state.
     */
    reset(): void {
        this._loading.set(false);
        this._hasSearched.set(false);
        this._searchedPhone.set('');
        this._orders.set([]);
        this._expandedOrderIds.set(new Set());
        this._error.set(null);
    }
}
