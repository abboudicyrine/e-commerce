import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ConfirmationService } from 'primeng/api';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { ProductsStore } from '../../store/products.store';
import { Product } from '../../models/product.model';
import { ProductImagesComponent } from '../../components/product-images/product-images.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { LOW_STOCK_THRESHOLD } from '@/app/features/stock/models/stock.model';

@Component({
    selector: 'app-product-list',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        ReactiveFormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        TextareaModule,
        InputNumberModule,
        SelectModule,
        ToggleSwitchModule,
        DialogModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        PageHeaderComponent,
        ProductImagesComponent,
        MoneyFormatPipe
    ],
    templateUrl: './product-list.component.html',
    styleUrl: './product-list.component.scss'
})
export class ProductListComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    readonly store = inject(ProductsStore);
    private readonly confirmationService = inject(ConfirmationService);

    // Readonly signals delegated from ProductsStore
    readonly products = this.store.products;
    readonly categories = this.store.categories;
    readonly loading = this.store.loading;

    // Component-local UI/Dialog state
    readonly selectedProduct = signal<Product | null>(null);
    readonly dialogVisible = signal<boolean>(false);
    readonly isEditMode = signal<boolean>(false);

    // State for Images Dialog
    readonly imagesDialogVisible = signal<boolean>(false);
    readonly selectedProductForImages = signal<Product | null>(null);

    productForm!: FormGroup;

    ngOnInit(): void {
        this.initForm();
        this.store.loadProducts();
        this.store.loadCategories();
    }

    private initForm(): void {
        this.productForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
            categoryId: [null, [Validators.required]],
            price: [null, [Validators.required, Validators.min(0)]],
            stockQuantity: [0, [Validators.required, Validators.min(0)]],
            description: [''],
            active: [true]
        });
    }

    openCreateDialog(): void {
        this.selectedProduct.set(null);
        this.isEditMode.set(false);
        this.productForm.get('stockQuantity')?.enable();
        this.productForm.reset({
            name: '',
            categoryId: null,
            price: null,
            stockQuantity: 0,
            description: '',
            active: true
        });
        this.dialogVisible.set(true);
    }

    openEditDialog(product: Product): void {
        this.selectedProduct.set(product);
        this.isEditMode.set(true);
        this.productForm.patchValue({
            name: product.name,
            categoryId: product.categoryId,
            price: product.price,
            stockQuantity: product.stockQuantity ?? 0,
            description: product.description || '',
            active: product.active ?? true
        });
        this.productForm.get('stockQuantity')?.disable();
        this.dialogVisible.set(true);
    }

    closeDialog(): void {
        this.dialogVisible.set(false);
        this.selectedProduct.set(null);
    }

    openImagesDialog(product: Product): void {
        this.selectedProductForImages.set(product);
        this.imagesDialogVisible.set(true);
    }

    saveProduct(): void {
        if (this.productForm.invalid) {
            this.productForm.markAllAsTouched();
            return;
        }

        const formValue = this.productForm.getRawValue();
        const payload: Partial<Product> = {
            name: formValue.name.trim(),
            categoryId: Number(formValue.categoryId),
            price: Number(formValue.price),
            stockQuantity: Number(formValue.stockQuantity),
            description: formValue.description?.trim() || null,
            active: formValue.active ?? true
        };

        if (this.isEditMode() && this.selectedProduct()?.id) {
            const id = this.selectedProduct()!.id!;
            this.store.updateProduct(id, payload, () => {
                this.closeDialog();
            });
        } else {
            this.store.createProduct(payload, () => {
                this.closeDialog();
            });
        }
    }

    confirmDelete(product: Product): void {
        this.confirmationService.confirm({
            message: `Voulez-vous vraiment supprimer le produit "${product.name}" ?`,
            header: 'Confirmation de suppression',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Supprimer',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                if (product.id) {
                    this.store.deleteProduct(product.id);
                }
            }
        });
    }

    getCategoryName(categoryId: number): string {
        const cat = this.categories().find((c) => c.id === categoryId);
        return cat ? cat.name : '—';
    }

    readonly LOW_STOCK_THRESHOLD = LOW_STOCK_THRESHOLD;

    get dialogTitle(): string {
        return this.isEditMode() ? 'Modifier le produit' : 'Nouveau produit';
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.productForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    getStockSeverity(quantity: number): 'success' | 'warn' | 'danger' {
        if (quantity === 0) {
            return 'danger';
        }
        if (quantity <= this.LOW_STOCK_THRESHOLD) {
            return 'warn';
        }
        return 'success';
    }

    getStockLabel(quantity: number): string {
        if (quantity === 0) {
            return 'Rupture';
        }
        if (quantity <= this.LOW_STOCK_THRESHOLD) {
            return `${quantity} (Faible)`;
        }
        return `${quantity} en stock`;
    }
}
