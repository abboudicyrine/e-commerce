import { Injectable, computed, inject, signal } from '@angular/core';
import { StockService } from '../services/stock.service';
import {
    LOW_STOCK_THRESHOLD,
    RestockRequest,
    StockAdjustmentRequest,
    StockMovement,
    StockProduct,
    StockStatus
} from '../models/stock.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing inventory and stock movement operations.
 * Follows the ONAS Angular 21 Signal Store pattern.
 *
 * CRITICAL INVARIANT:
 * Stock quantities remain backend-authoritative.
 * Stock mutations update local quantities strictly using the backend-returned `stockAfter`.
 */
@Injectable({
    providedIn: 'root'
})
export class StockStore {
    private readonly stockService = inject(StockService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _products = signal<StockProduct[]>([]);
    private readonly _selectedStatus = signal<StockStatus>('ALL');
    private readonly _loading = signal<boolean>(false);
    private readonly _movements = signal<StockMovement[]>([]);
    private readonly _loadingMovements = signal<boolean>(false);
    private readonly _submittingAction = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly products = this._products.asReadonly();
    readonly selectedStatus = this._selectedStatus.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly movements = this._movements.asReadonly();
    readonly loadingMovements = this._loadingMovements.asReadonly();
    readonly submittingAction = this._submittingAction.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive KPI
    readonly totalProductsCount = computed<number>(() => this._products().length);
    readonly inStockCount = computed<number>(() =>
        this._products().filter((p) => p.stockQuantity > LOW_STOCK_THRESHOLD).length
    );
    readonly lowStockCount = computed<number>(() =>
        this._products().filter((p) => p.stockQuantity > 0 && p.stockQuantity <= LOW_STOCK_THRESHOLD).length
    );
    readonly outOfStockCount = computed<number>(() =>
        this._products().filter((p) => p.stockQuantity === 0).length
    );

    // Derived filtered products list
    readonly filteredProducts = computed<StockProduct[]>(() => {
        const status = this._selectedStatus();
        const list = this._products();

        if (status === 'IN_STOCK') {
            return list.filter((p) => p.stockQuantity > LOW_STOCK_THRESHOLD);
        }
        if (status === 'LOW_STOCK') {
            return list.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= LOW_STOCK_THRESHOLD);
        }
        if (status === 'OUT_OF_STOCK') {
            return list.filter((p) => p.stockQuantity === 0);
        }
        return list;
    });

    /**
     * Loads all stock products from the backend.
     */
    loadProducts(): void {
        this._loading.set(true);
        this._error.set(null);

        this.stockService.getStockProducts()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (res) => {
                    this._products.set(res.data || []);
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Impossible de charger la liste du stock';
                    this._error.set(msg);
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Updates active status filter.
     */
    setSelectedStatus(status: StockStatus): void {
        this._selectedStatus.set(status);
    }

    /**
     * Loads movement audit history for a specific product.
     */
    loadMovements(productId: number): void {
        this._loadingMovements.set(true);

        this.stockService.getProductMovements(productId)
            .pipe(finalize(() => this._loadingMovements.set(false)))
            .subscribe({
                next: (res) => {
                    this._movements.set(res.data || []);
                },
                error: (err) => {
                    const msg = err?.error?.message || "Impossible de charger l'historique des mouvements";
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Clears cached movements.
     */
    clearMovements(): void {
        this._movements.set([]);
    }

    /**
     * Performs a stock restock (entry) operation.
     * Updates local product stock from backend response (`movement.stockAfter`).
     */
    restock(productId: number, request: RestockRequest, onSuccess?: (movement: StockMovement) => void): void {
        this._submittingAction.set(true);

        this.stockService.restock(productId, request)
            .pipe(finalize(() => this._submittingAction.set(false)))
            .subscribe({
                next: (res) => {
                    const movement = res.data;
                    this.toastService.success('Succès', `Stock réapprovisionné (+${request.quantity}) avec succès`);

                    if (movement) {
                        this.updateProductStockLocal(productId, movement.stockAfter);
                        onSuccess?.(movement);
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Erreur lors du réapprovisionnement';
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Performs an inventory adjustment (correction) operation.
     * Updates local product stock from backend response (`movement.stockAfter`).
     */
    adjust(productId: number, request: StockAdjustmentRequest, onSuccess?: (movement: StockMovement) => void): void {
        this._submittingAction.set(true);

        this.stockService.adjust(productId, request)
            .pipe(finalize(() => this._submittingAction.set(false)))
            .subscribe({
                next: (res) => {
                    const movement = res.data;
                    this.toastService.success('Succès', 'Stock physique ajusté avec succès');

                    if (movement) {
                        this.updateProductStockLocal(productId, movement.stockAfter);
                        onSuccess?.(movement);
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || "Erreur lors de l'ajustement du stock";
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Synchronizes a product's stock in local state without full reload.
     */
    updateProductStockLocal(productId: number, newStockQuantity: number): void {
        this._products.update((list) =>
            list.map((p) => (p.id === productId ? { ...p, stockQuantity: newStockQuantity } : p))
        );
    }
}
