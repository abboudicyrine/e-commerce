import { Injectable, computed, inject, signal } from '@angular/core';
import { OrderService } from '../services/order.service';
import { Order, OrderStatus } from '../models/order.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing admin orders state and lifecycle transitions.
 * Follows the ONAS Angular 21 Signal Store pattern.
 *
 * CRITICAL BUSINESS INVARIANTS:
 * 1. Allowed transitions: PENDING -> CONFIRMED or PENDING -> CANCELLED.
 * 2. CONFIRMED and CANCELLED orders cannot be modified.
 * 3. Stock decrement occurs strictly on backend upon confirmation.
 *    Frontend never performs authoritative stock calculations.
 */
@Injectable({
    providedIn: 'root'
})
export class OrdersStore {
    private readonly orderService = inject(OrderService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _orders = signal<Order[]>([]);
    private readonly _selectedStatus = signal<string>('ALL');
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly orders = this._orders.asReadonly();
    readonly selectedStatus = this._selectedStatus.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly totalOrdersCount = computed<number>(() => this._orders().length);
    readonly pendingOrdersCount = computed<number>(() =>
        this._orders().filter((o) => o.status === 'PENDING').length
    );
    readonly confirmedOrdersCount = computed<number>(() =>
        this._orders().filter((o) => o.status === 'CONFIRMED').length
    );
    readonly cancelledOrdersCount = computed<number>(() =>
        this._orders().filter((o) => o.status === 'CANCELLED').length
    );

    readonly displayedOrders = computed<Order[]>(() => {
        const list = this._orders();
        const status = this._selectedStatus();
        if (status === 'ALL') {
            return list;
        }
        return list.filter((o) => o.status === status);
    });

    /**
     * Loads all orders from backend.
     */
    loadOrders(onSuccess?: (orders: Order[]) => void): void {
        this._loading.set(true);
        this._error.set(null);

        this.orderService.getAll()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (response) => {
                    const list = response.data || [];
                    this._orders.set(list);
                    onSuccess?.(list);
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Erreur lors du chargement des commandes';
                    this._error.set(msg);
                }
            });
    }

    /**
     * Sets the active status filter.
     */
    setSelectedStatus(status: string): void {
        this._selectedStatus.set(status);
    }

    /**
     * Confirms a PENDING order.
     * Delegates stock decrement entirely to the backend and updates frontend state with response.
     */
    confirmOrder(orderId: number, onSuccess?: (updatedOrder: Order) => void, onError?: (err: any) => void): void {
        const target = this._orders().find((o) => o.id === orderId);
        if (target && target.status !== 'PENDING') {
            this.toastService.warn('Attention', 'Seules les commandes en attente peuvent être confirmées');
            return;
        }

        this.orderService.confirm(orderId).subscribe({
            next: (res) => {
                const updated = res.data;
                this.updateOrderLocally(updated);
                this.toastService.success('Succès', 'Commande confirmée avec succès');
                onSuccess?.(updated);
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la confirmation de la commande';
                this.toastService.error('Erreur', msg);
                onError?.(err);
            }
        });
    }

    /**
     * Cancels a PENDING order.
     * Transitions status to CANCELLED on backend.
     */
    cancelOrder(orderId: number, onSuccess?: (updatedOrder: Order) => void, onError?: (err: any) => void): void {
        const target = this._orders().find((o) => o.id === orderId);
        if (target && target.status !== 'PENDING') {
            this.toastService.warn('Attention', 'Seules les commandes en attente peuvent être annulées');
            return;
        }

        this.orderService.cancel(orderId).subscribe({
            next: (res) => {
                const updated = res.data;
                this.updateOrderLocally(updated);
                this.toastService.success('Succès', 'Commande annulée avec succès');
                onSuccess?.(updated);
            },
            error: (err) => {
                const msg = err?.error?.message || "Erreur lors de l'annulation de la commande";
                this.toastService.error('Erreur', msg);
                onError?.(err);
            }
        });
    }

    /**
     * Updates an order instance in local state without full reload.
     */
    updateOrderLocally(updatedOrder: Order): void {
        this._orders.update((list) =>
            list.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        );
    }

    /**
     * Finds an order by its ID from the store.
     */
    getOrderById(orderId: number): Order | undefined {
        return this._orders().find((o) => o.id === orderId);
    }
}
