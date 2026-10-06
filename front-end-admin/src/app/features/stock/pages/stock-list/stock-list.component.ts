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
import { ToastService } from '@/app/core/ui/toast.service';
import { ProductImageService } from '@/app/features/products/services/product-image.service';
import { StockService } from '../../services/stock.service';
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
    private readonly stockService = inject(StockService);
    private readonly toastService = inject(ToastService);
    private readonly productImageService = inject(ProductImageService);

    readonly LOW_STOCK_THRESHOLD = LOW_STOCK_THRESHOLD;

    // State
    products = signal<StockProduct[]>([]);
    loading = signal<boolean>(false);
    selectedStatus = signal<StockStatus>('ALL');
    failedImageIds = signal<Set<number>>(new Set<number>());

    // Dialog state
    manageDialogVisible = signal<boolean>(false);
    selectedProduct = signal<StockProduct | null>(null);
    movements = signal<StockMovement[]>([]);
    loadingMovements = signal<boolean>(false);
    activeAction = signal<'RESTOCK' | 'ADJUST'>('RESTOCK');
    submittingAction = signal<boolean>(false);

    // Forms
    restockForm!: FormGroup;
    adjustForm!: FormGroup;

    readonly statusOptions: StockStatusOption[] = [
        { label: 'Tous les statuts', value: 'ALL' },
        { label: 'En stock (> 3)', value: 'IN_STOCK' },
        { label: 'Stock faible (≤ 3)', value: 'LOW_STOCK' },
        { label: 'En rupture (0)', value: 'OUT_OF_STOCK' }
    ];

    // Computed KPI
    totalProductsCount = computed(() => this.products().length);
    inStockCount = computed(() => this.products().filter(p => p.stockQuantity > LOW_STOCK_THRESHOLD).length);
    lowStockCount = computed(() => this.products().filter(p => p.stockQuantity > 0 && p.stockQuantity <= LOW_STOCK_THRESHOLD).length);
    outOfStockCount = computed(() => this.products().filter(p => p.stockQuantity === 0).length);

    // Filtered products list
    filteredProducts = computed(() => {
        const status = this.selectedStatus();
        const list = this.products();

        if (status === 'IN_STOCK') {
            return list.filter(p => p.stockQuantity > LOW_STOCK_THRESHOLD);
        }
        if (status === 'LOW_STOCK') {
            return list.filter(p => p.stockQuantity > 0 && p.stockQuantity <= LOW_STOCK_THRESHOLD);
        }
        if (status === 'OUT_OF_STOCK') {
            return list.filter(p => p.stockQuantity === 0);
        }
        return list;
    });

    // Computed adjustment diff
    calculatedDiff = computed(() => {
        const prod = this.selectedProduct();
        if (!prod) return 0;
        const formVal = this.adjustForm?.get('newStock')?.value;
        if (formVal === null || formVal === undefined || isNaN(formVal)) return 0;
        return Number(formVal) - prod.stockQuantity;
    });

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
        this.loading.set(true);
        this.stockService.getStockProducts().subscribe({
            next: (res) => {
                this.products.set(res.data || []);
                this.loading.set(false);
            },
            error: () => {
                this.loading.set(false);
                this.toastService.error('Erreur', 'Impossible de charger la liste du stock');
            }
        });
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
        this.movements.set([]);
    }

    loadMovements(productId: number): void {
        this.loadingMovements.set(true);
        this.stockService.getProductMovements(productId).subscribe({
            next: (res) => {
                this.movements.set(res.data || []);
                this.loadingMovements.set(false);
            },
            error: () => {
                this.loadingMovements.set(false);
                this.toastService.error('Erreur', 'Impossible de charger l\'historique des mouvements');
            }
        });
    }

    submitRestock(): void {
        if (this.restockForm.invalid) {
            this.restockForm.markAllAsTouched();
            return;
        }

        const prod = this.selectedProduct();
        if (!prod) return;

        const { quantity, reason } = this.restockForm.value;
        this.submittingAction.set(true);

        this.stockService.restock(prod.id, {
            quantity: Number(quantity),
            reason: reason?.trim() || undefined
        }).subscribe({
            next: (res) => {
                this.submittingAction.set(false);
                this.toastService.success('Succès', `Stock réapprovisionné (+${quantity}) avec succès`);

                // Update local state
                const updatedStock = res.data?.stockAfter ?? (prod.stockQuantity + Number(quantity));
                this.updateProductStockLocal(prod.id, updatedStock);

                // Reset form & reload movements
                this.restockForm.reset({ quantity: 1, reason: '' });
                this.loadMovements(prod.id);
            },
            error: (err) => {
                this.submittingAction.set(false);
                const msg = err?.error?.message || 'Erreur lors du réapprovisionnement';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    submitAdjust(): void {
        if (this.adjustForm.invalid) {
            this.adjustForm.markAllAsTouched();
            return;
        }

        const prod = this.selectedProduct();
        if (!prod) return;

        const { newStock, reason } = this.adjustForm.value;
        this.submittingAction.set(true);

        this.stockService.adjust(prod.id, {
            newStock: Number(newStock),
            reason: reason.trim()
        }).subscribe({
            next: (res) => {
                this.submittingAction.set(false);
                this.toastService.success('Succès', 'Stock physique ajusté avec succès');

                // Update local state
                const updatedStock = res.data?.stockAfter ?? Number(newStock);
                this.updateProductStockLocal(prod.id, updatedStock);

                // Reset form & reload movements
                this.adjustForm.reset({ newStock: updatedStock, reason: '' });
                this.loadMovements(prod.id);
            },
            error: (err) => {
                this.submittingAction.set(false);
                const msg = err?.error?.message || 'Erreur lors de l\'ajustement du stock';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    private updateProductStockLocal(productId: number, newStock: number): void {
        this.products.update(items =>
            items.map(p => p.id === productId ? { ...p, stockQuantity: newStock } : p)
        );
        const currentSelected = this.selectedProduct();
        if (currentSelected && currentSelected.id === productId) {
            this.selectedProduct.set({ ...currentSelected, stockQuantity: newStock });
            this.adjustForm.patchValue({ newStock });
        }
    }

    // UI helpers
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

    getImageUrl(relativePathOrUrl: string | null | undefined): string {
        if (!relativePathOrUrl) {
            return '';
        }
        return this.productImageService.getImageUrl(relativePathOrUrl);
    }

    hasValidImage(product: StockProduct | null | undefined): boolean {
        if (!product || !product.mainImageUrl) {
            return false;
        }
        return !this.failedImageIds().has(product.id);
    }

    onImageError(productId: number): void {
        this.failedImageIds.update((set) => {
            const next = new Set(set);
            next.add(productId);
            return next;
        });
    }
}
