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
import { ToastService } from '@/app/core/ui/toast.service';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { CategoryService } from '@/app/features/categories/services/category.service';
import { Category } from '@/app/features/categories/models/category.model';
import { ProductImagesComponent } from '../../components/product-images/product-images.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';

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
    private readonly productService = inject(ProductService);
    private readonly categoryService = inject(CategoryService);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);

    // Signals for local state
    products = signal<Product[]>([]);
    categories = signal<Category[]>([]);
    selectedProduct = signal<Product | null>(null);
    dialogVisible = signal<boolean>(false);
    isEditMode = signal<boolean>(false);

    // State for Images Dialog
    imagesDialogVisible = signal<boolean>(false);
    selectedProductForImages = signal<Product | null>(null);

    productForm!: FormGroup;

    ngOnInit(): void {
        this.initForm();
        this.loadProducts();
        this.loadCategories();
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

    loadProducts(): void {
        this.productService.getAll().subscribe({
            next: (response) => {
                this.products.set(response.data || []);
            }
        });
    }

    loadCategories(): void {
        this.categoryService.getAll().subscribe({
            next: (response) => {
                this.categories.set(response.data || []);
            }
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
            this.productService.update(id, payload).subscribe({
                next: () => {
                    this.toastService.success('Succès', 'Produit modifié avec succès');
                    this.closeDialog();
                    this.loadProducts();
                }
            });
        } else {
            this.productService.create(payload).subscribe({
                next: () => {
                    this.toastService.success('Succès', 'Produit créé avec succès');
                    this.closeDialog();
                    this.loadProducts();
                }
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
                    this.productService.delete(product.id).subscribe({
                        next: () => {
                            this.toastService.success('Succès', 'Produit supprimé avec succès');
                            this.loadProducts();
                        }
                    });
                }
            }
        });
    }

    get dialogTitle(): string {
        return this.isEditMode() ? 'Modifier le produit' : 'Ajouter un produit';
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.productForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    getStockSeverity(quantity: number): 'success' | 'warn' | 'danger' {
        if (quantity === 0) {
            return 'danger';
        }
        if (quantity <= 10) {
            return 'warn';
        }
        return 'success';
    }

    getStockLabel(quantity: number): string {
        if (quantity === 0) {
            return 'Rupture';
        }
        if (quantity <= 10) {
            return `${quantity} (Faible)`;
        }
        return `${quantity} en stock`;
    }
}
