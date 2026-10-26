import { Component, OnInit, ViewChild, computed, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ProgressBarModule } from 'primeng/progressbar';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';
import { ProductImageService } from '@/app/features/products/services/product-image.service';
import { StockStore } from '../../store/stock.store';
import {
    LOW_STOCK_THRESHOLD,
    StockMovement,
    StockMovementType,
    StockProduct,
    StockStatus
} from '../../models/stock.model';

@Component({
    selector: 'app-stock-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        InputNumberModule,
        DialogModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        ProgressBarModule,
        PageHeaderComponent,
        MoneyFormatPipe,
        MediaUrlPipe
    ],
    templateUrl: './stock-list.component.html',
    styleUrl: './stock-list.component.scss'
})
export class StockListComponent implements OnInit {
    @ViewChild('dt') dt?: Table;

    private readonly fb = inject(FormBuilder);
    private readonly destroyRef = inject(DestroyRef);
    readonly store = inject(StockStore);
    private readonly productImageService = inject(ProductImageService);

    readonly LOW_STOCK_THRESHOLD = LOW_STOCK_THRESHOLD;

    // Readonly signals delegated from StockStore
    readonly products = this.store.products;
    readonly loading = this.store.loading;
    readonly selectedStatus = this.store.selectedStatus;
    readonly movements = this.store.movements;
    readonly loadingMovements = this.store.loadingMovements;
    readonly submittingAction = this.store.submittingAction;

    // KPIs delegated from StockStore
    readonly totalProductsCount = this.store.totalProductsCount;
    readonly inStockCount = this.store.inStockCount;
    readonly lowStockCount = this.store.lowStockCount;
    readonly outOfStockCount = this.store.outOfStockCount;
    readonly filteredProducts = this.store.filteredProducts;

    // Component-local UI/Dialog state
    readonly failedImageIds = signal<Set<number>>(new Set<number>());
    readonly manageDialogVisible = signal<boolean>(false);
    readonly selectedProduct = signal<StockProduct | null>(null);
    readonly activeAction = signal<'RESTOCK' | 'ADJUST'>('RESTOCK');
    readonly historyOpen = signal<boolean>(false);

    // Live preview reactive signal trackers
    // Restock quantity starts empty (null) — never silently defaulted to 0 or 1.
    readonly restockQuantity = signal<number | null>(null);
    readonly adjustNewStock = signal<number>(0);

    // Guard against repeated API calls for movement history
    private historyLoadedForProductId: number | null = null;

    // Forms
    restockForm!: FormGroup;
    adjustForm!: FormGroup;

    // Computed live previews
    readonly restockQuantityEmpty = computed(() => this.restockQuantity() === null);
    readonly restockQuantityValid = computed(() => StockListComponent.isPositiveInteger(this.restockQuantity()));

    /** Estimated stock, only when the quantity is a valid positive integer. */
    readonly restockNewStock = computed<number | null>(() => {
        const prod = this.selectedProduct();
        const qty = this.restockQuantity();
        if (!prod || !StockListComponent.isPositiveInteger(qty)) return null;
        return prod.stockQuantity + qty;
    });

    readonly calculatedDiff = computed(() => {
        const prod = this.selectedProduct();
        if (!prod) return 0;
        return (this.adjustNewStock() ?? prod.stockQuantity) - prod.stockQuantity;
    });

    ngOnInit(): void {
        this.initForms();
        this.loadProducts();
    }

    private initForms(): void {
        this.restockForm = this.fb.group({
            // Empty by default; must be a strictly positive integer (rejects 0, negatives, decimals, NaN).
            quantity: [null, [Validators.required, Validators.pattern(/^[1-9]\d*$/)]],
            reason: ['']
        });

        this.adjustForm = this.fb.group({
            newStock: [0, [Validators.required, Validators.min(0)]],
            reason: ['', [Validators.required, Validators.minLength(3)]]
        });

        // Track live preview values reactively
        this.restockForm.get('quantity')?.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((qty) => {
                // Keep the raw value: empty stays null, invalid values stay invalid (no silent coercion).
                this.restockQuantity.set(qty === null || qty === undefined || qty === '' ? null : Number(qty));
            });

        this.adjustForm.get('newStock')?.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((stock) => {
                this.adjustNewStock.set(typeof stock === 'number' && !isNaN(stock) ? stock : 0);
            });
    }

    loadProducts(): void {
        this.store.loadProducts();
    }

    onStatusChange(status: StockStatus): void {
        this.store.setSelectedStatus(status);
        if (this.dt) {
            this.dt.first = 0;
        }
    }

    openManageDialog(product: StockProduct): void {
        this.selectedProduct.set(product);
        this.activeAction.set('RESTOCK');
        this.historyOpen.set(false);
        this.historyLoadedForProductId = null;

        // Reset trackers and forms to current product baseline
        this.resetRestockForm();
        this.adjustNewStock.set(product.stockQuantity);

        this.adjustForm.reset({
            newStock: product.stockQuantity,
            reason: ''
        });

        this.manageDialogVisible.set(true);
    }

    closeManageDialog(): void {
        this.manageDialogVisible.set(false);
        this.selectedProduct.set(null);
        this.historyOpen.set(false);
        this.historyLoadedForProductId = null;
        this.store.clearMovements();
    }

    /** Switches operation mode; returning to Replenishment always starts with an empty quantity. */
    setAction(action: 'RESTOCK' | 'ADJUST'): void {
        if (action === this.activeAction()) return;
        if (action === 'RESTOCK') {
            this.resetRestockForm();
        }
        this.activeAction.set(action);
    }

    /** "+" : empty → 1, valid → +1, invalid non-empty value → unchanged (user must correct it). */
    incrementQuantity(): void {
        const ctrl = this.restockForm.get('quantity');
        if (!ctrl) return;
        const qty = this.restockQuantity();
        if (qty === null) {
            ctrl.setValue(1);
        } else if (StockListComponent.isPositiveInteger(qty)) {
            ctrl.setValue(qty + 1);
        }
        ctrl.markAsTouched();
    }

    /** "−" : no-op when empty, invalid or already at 1 (never produces 0 or negatives). */
    decrementQuantity(): void {
        const ctrl = this.restockForm.get('quantity');
        const qty = this.restockQuantity();
        if (!ctrl || !StockListComponent.isPositiveInteger(qty) || qty <= 1) return;
        ctrl.setValue(qty - 1);
        ctrl.markAsTouched();
    }

    private resetRestockForm(): void {
        this.restockQuantity.set(null);
        this.restockForm.reset({ quantity: null, reason: '' });
    }

    private static isPositiveInteger(value: number | null): value is number {
        return value !== null && Number.isInteger(value) && value >= 1;
    }

    toggleHistory(): void {
        const next = !this.historyOpen();
        this.historyOpen.set(next);
        const prod = this.selectedProduct();
        if (next && prod && this.historyLoadedForProductId !== prod.id) {
            this.historyLoadedForProductId = prod.id;
            this.loadMovements(prod.id);
        }
    }

    loadMovements(productId: number): void {
        this.store.loadMovements(productId);
    }

    submitRestock(): void {
        if (this.submittingAction()) return;
        if (this.restockForm.invalid || !this.restockQuantityValid()) {
            this.restockForm.markAllAsTouched();
            return;
        }

        const prod = this.selectedProduct();
        if (!prod) return;

        const { quantity, reason } = this.restockForm.value;

        this.store.restock(
            prod.id,
            {
                quantity: Number(quantity),
                reason: reason?.trim() || undefined
            },
            (movement) => {
                // Update local dialog reference
                this.selectedProduct.set({
                    ...prod,
                    stockQuantity: movement.stockAfter
                });

                // Reset restock form to empty
                this.resetRestockForm();

                // Also update adjust baseline to new stock quantity
                this.adjustNewStock.set(movement.stockAfter);
                this.adjustForm.patchValue({ newStock: movement.stockAfter });

                // Reload movements if accordion is open, else invalidate cache
                if (this.historyOpen()) {
                    this.loadMovements(prod.id);
                } else {
                    this.historyLoadedForProductId = null;
                }
            }
        );
    }

    submitAdjust(): void {
        if (this.submittingAction()) return;
        if (this.adjustForm.invalid) {
            this.adjustForm.markAllAsTouched();
            return;
        }

        const prod = this.selectedProduct();
        if (!prod) return;

        const { newStock, reason } = this.adjustForm.value;

        this.store.adjust(
            prod.id,
            {
                newStock: Number(newStock),
                reason: reason.trim()
            },
            (movement) => {
                // Update local dialog reference
                this.selectedProduct.set({
                    ...prod,
                    stockQuantity: movement.stockAfter
                });

                // Reset adjust form and preview tracker
                this.adjustNewStock.set(movement.stockAfter);
                this.adjustForm.reset({ newStock: movement.stockAfter, reason: '' });

                // Reload movements if accordion is open, else invalidate cache
                if (this.historyOpen()) {
                    this.loadMovements(prod.id);
                } else {
                    this.historyLoadedForProductId = null;
                }
            }
        );
    }

    getImageUrl(relativePathOrUrl: string | null | undefined): string {
        return this.productImageService.getImageUrl(relativePathOrUrl || '');
    }

    hasValidImage(product: StockProduct): boolean {
        return !!product.mainImageUrl && !this.failedImageIds().has(product.id);
    }

    onImageError(productId: number): void {
        this.failedImageIds.update((set) => {
            const next = new Set(set);
            next.add(productId);
            return next;
        });
    }

    getStockStatusLabel(qty: number): string {
        if (qty === 0) return 'Rupture';
        if (qty <= LOW_STOCK_THRESHOLD) return 'Stock faible';
        return 'En stock';
    }

    getStockStatusSeverity(qty: number): 'success' | 'warn' | 'danger' {
        if (qty === 0) return 'danger';
        if (qty <= LOW_STOCK_THRESHOLD) return 'warn';
        return 'success';
    }

    getMovementTypeLabel(type: StockMovementType): string {
        switch (type) {
            case 'INITIAL': return 'Stock initial';
            case 'IN': return 'Réassort';
            case 'OUT': return 'Commande';
            case 'ADJUSTMENT': return 'Ajustement';
            default: return type;
        }
    }

    getMovementTypeSeverity(type: StockMovementType): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        switch (type) {
            case 'INITIAL': return 'secondary';
            case 'IN': return 'success';
            case 'OUT': return 'danger';
            case 'ADJUSTMENT': return 'warn';
            default: return 'info';
        }
    }
}
