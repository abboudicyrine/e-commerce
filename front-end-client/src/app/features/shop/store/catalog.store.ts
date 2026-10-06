import { Injectable, computed, inject, signal } from '@angular/core';
import { CatalogService } from '../services/catalog.service';
import { CatalogProduct } from '../models/catalog-product.model';
import { Category } from '../models/category.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing the client catalog state.
 * Follows the ONAS Angular 21 Signal Store pattern.
 */
@Injectable({
    providedIn: 'root'
})
export class CatalogStore {
    private readonly catalogService = inject(CatalogService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _categories = signal<Category[]>([]);
    private readonly _products = signal<CatalogProduct[]>([]);
    private readonly _selectedCategoryId = signal<number | null>(null);
    private readonly _searchQuery = signal<string>('');
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly categories = this._categories.asReadonly();
    readonly products = this._products.asReadonly();
    readonly selectedCategoryId = this._selectedCategoryId.asReadonly();
    readonly searchQuery = this._searchQuery.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly filteredProducts = computed<CatalogProduct[]>(() => {
        const catId = this._selectedCategoryId();
        const query = this._searchQuery().trim().toLowerCase();

        return this._products().filter((product) => {
            if (catId !== null && product.categoryId !== catId) {
                return false;
            }
            if (query) {
                const nameMatch = product.name?.toLowerCase().includes(query);
                const descMatch = product.description?.toLowerCase().includes(query);
                const catMatch = product.categoryName?.toLowerCase().includes(query);
                return !!(nameMatch || descMatch || catMatch);
            }
            return true;
        });
    });

    readonly selectedCategory = computed<Category | null>(() => {
        const id = this._selectedCategoryId();
        if (id === null) return null;
        return this._categories().find((c) => c.id === id) ?? null;
    });

    readonly hasProducts = computed<boolean>(() => {
        return this.filteredProducts().length > 0;
    });

    readonly isEmpty = computed<boolean>(() => {
        return !this._loading() && this.filteredProducts().length === 0;
    });

    /**
     * Loads categories and products from the catalog API service.
     */
    loadCatalog(): void {
        this._loading.set(true);
        this._error.set(null);

        // Load categories
        this.catalogService.getCategories().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    this._categories.set(res.data);
                }
            },
            error: (err) => {
                const msg = err?.error?.message || 'Impossible de charger les catégories';
                this.toastService.error('Erreur', msg);
            }
        });

        // Load products
        this.catalogService.getProducts()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (res) => {
                    if (res.success && res.data) {
                        this._products.set(res.data);
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Impossible de charger les produits de la boutique';
                    this._error.set(msg);
                    this.toastService.error('Erreur', msg);
                }
            });
    }

    /**
     * Sets the active category filter by id.
     */
    selectCategory(categoryId: number | null): void {
        this._selectedCategoryId.set(categoryId);
    }

    /**
     * Sets the active text search query.
     */
    setSearchQuery(query: string): void {
        this._searchQuery.set(query ?? '');
    }

    /**
     * Clears all filters (both category and search query).
     */
    resetFilters(): void {
        this._selectedCategoryId.set(null);
        this._searchQuery.set('');
    }

    /**
     * Synchronizes selected category from a query param (id or slug).
     */
    syncCategory(slugOrId: string | null): void {
        if (!slugOrId) {
            this._selectedCategoryId.set(null);
            return;
        }

        const numericId = Number(slugOrId);
        if (!isNaN(numericId) && numericId > 0) {
            this._selectedCategoryId.set(numericId);
            return;
        }

        const cats = this._categories();
        if (cats.length > 0) {
            const found = cats.find(
                (c) =>
                    c.slug?.toLowerCase() === slugOrId.toLowerCase() ||
                    c.name?.toLowerCase() === slugOrId.toLowerCase()
            );
            if (found) {
                this._selectedCategoryId.set(found.id);
            }
        }
    }
}
