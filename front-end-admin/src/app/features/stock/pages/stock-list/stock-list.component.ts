import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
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
    StockStatus,
    StockStatusOption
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
        SelectModule,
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
    private readonly fb = inject(FormBuilder);
    readonly store = inject(StockStore);
    private readonly productImageService = inject(ProductImageService);

    readonly LOW_STOCK_THRESHOLD = LOW_STOCK_THRESHOLD;

    // Readonly signals delegated from StockStore
    readonly products = this.store.products;
    readonly loading = this.store.loading;
    readonly selectedStatus = signal<StockStatus>('ALL');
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

    // Forms
    restockForm!: FormGroup;
    adjustForm!: FormGroup;

    readonly statusOptions: StockStatusOption[] = [
        { label: 'Tous les statuts', value: 'ALL' },
        { label: 'En stock (> 3)', value: 'IN_STOCK' },
        { label: 'Stock faible (≤ 3)', value: 'LOW_STOCK' },
        { label: 'En rupture (0)', value: 'OUT_OF_STOCK' }
    ];

    // Computed adjustment diff for preview in dialog
    calculatedDiff = computed(() => {
        const prod = this.selectedProduct();
        if (!prod) return 0;
        const formVal = this.adjustForm?.get('newStock')?.value;
        if (formVal === null || formVal === undefined || isNaN(formVal)) return 0;
        return Number(formVal) - prod.stockQuantity;
    });

    constructor() {
        const origSet = this.selectedStatus.set.bind(this.selectedStatus);
        this.selectedStatus.set = (val: StockStatus) => {
            origSet(val);
            this.store.setSelectedStatus(val);
        };
    }

    ngOnInit(): void {
        this.initForms();
        this.loadProducts();
    }

    private initForms(): void {
        this.restockForm = this.fb.group({
            quantity: [1, [Validators.required, Validators.min(1)]],
            reason: ['']
        });

        this.adjustForm = this.fb.group({
            newStock: [0, [Validators.required, Validators.min(0)]],
            reason: ['', [Validators.required, Validators.minLength(3)]]
        });
    }

    loadProducts(): void {
        this.store.loadProducts();
    }

    onStatusChange(status: StockStatus): void {
        this.store.setSelectedStatus(status);
    }

    openManageDialog(product: StockProduct): void {
        this.selectedProduct.set(product);
        this.activeAction.set('RESTOCK');

        // Reset forms
        this.restockForm.reset({
            quantity: 1,
            reason: ''
        });

        this.adjustForm.reset({
            newStock: product.stockQuantity,
            reason: ''
        });

        this.manageDialogVisible.set(true);
        this.loadMovements(product.id);
    }

    closeManageDialog(): void {
        this.manageDialogVisible.set(false);
        this.selectedProduct.set(null);
        this.store.clearMovements();
    }

    loadMovements(productId: number): void {
        this.store.loadMovements(productId);
    }

    submitRestock(): void {
        if (this.restockForm.invalid) {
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
                // Reset form & reload movements
                this.restockForm.reset({ quantity: 1, reason: '' });
                this.loadMovements(prod.id);
            }
        );
    }

    submitAdjust(): void {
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
                // Reset form & reload movements
                this.adjustForm.reset({ newStock: movement.stockAfter, reason: '' });
                this.loadMovements(prod.id);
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
