import { Injectable, computed, inject, signal } from '@angular/core';
import { ProductService } from '../services/product.service';
import { Product } from '../models/product.model';
import { CategoryService } from '@/app/features/categories/services/category.service';
import { Category } from '@/app/features/categories/models/category.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing product catalog administration state.
 * Follows the ONAS Angular 21 Signal Store pattern.
 */
@Injectable({
    providedIn: 'root'
})
export class ProductsStore {
    private readonly productService = inject(ProductService);
    private readonly categoryService = inject(CategoryService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _products = signal<Product[]>([]);
    private readonly _categories = signal<Category[]>([]);
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly products = this._products.asReadonly();
    readonly categories = this._categories.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly totalCount = computed<number>(() => this._products().length);
    readonly activeProducts = computed<Product[]>(() =>
        this._products().filter((p) => p.active !== false)
    );
    readonly hasProducts = computed<boolean>(() => this._products().length > 0);
    readonly isEmpty = computed<boolean>(() => !this._loading() && this._products().length === 0);

    /**
     * Loads all products from the backend.
     */
    loadProducts(): void {
        this._loading.set(true);
        this._error.set(null);

        this.productService.getAll()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (response) => {
                    this._products.set(response.data || []);
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Erreur lors du chargement des produits';
                    this._error.set(msg);
                }
            });
    }

    /**
     * Loads available categories required for product assignment.
     */
    loadCategories(): void {
        this.categoryService.getAll().subscribe({
            next: (response) => {
                this._categories.set(response.data || []);
            },
            error: () => {
                // If categories fail, keep previous list
            }
        });
    }

    /**
     * Creates a new product and reloads the products list.
     */
    createProduct(payload: Partial<Product>, onSuccess?: () => void): void {
        this.productService.create(payload).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Produit créé avec succès');
                this.loadProducts();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la création du produit';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    /**
     * Updates an existing product and reloads the products list.
     */
    updateProduct(id: number, payload: Partial<Product>, onSuccess?: () => void): void {
        this.productService.update(id, payload).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Produit modifié avec succès');
                this.loadProducts();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la modification du produit';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    /**
     * Deletes a product and reloads the products list.
     */
    deleteProduct(id: number, onSuccess?: () => void): void {
        this.productService.delete(id).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Produit supprimé avec succès');
                this.loadProducts();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la suppression du produit';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    /**
     * Refreshes both products and categories.
     */
    refresh(): void {
        this.loadProducts();
        this.loadCategories();
    }
}
