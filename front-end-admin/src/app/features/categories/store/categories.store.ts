import { Injectable, computed, inject, signal } from '@angular/core';
import { CategoryService } from '../services/category.service';
import { Category } from '../models/category.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { finalize } from 'rxjs';

/**
 * Signal-based Store managing administration state for product categories.
 * Follows the ONAS Angular 21 Signal Store pattern.
 */
@Injectable({
    providedIn: 'root'
})
export class CategoriesStore {
    private readonly categoryService = inject(CategoryService);
    private readonly toastService = inject(ToastService);

    // Private writable state
    private readonly _categories = signal<Category[]>([]);
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly categories = this._categories.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly totalCount = computed<number>(() => this._categories().length);
    readonly activeCategories = computed<Category[]>(() =>
        this._categories().filter((c) => c.active !== false)
    );
    readonly hasCategories = computed<boolean>(() => this._categories().length > 0);
    readonly isEmpty = computed<boolean>(() => !this._loading() && this._categories().length === 0);

    /**
     * Loads all categories from the backend.
     */
    loadCategories(): void {
        this._loading.set(true);
        this._error.set(null);

        this.categoryService.getAll()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (response) => {
                    this._categories.set(response.data || []);
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Erreur lors du chargement des catégories';
                    this._error.set(msg);
                }
            });
    }

    /**
     * Creates a new category and refreshes the categories list upon success.
     */
    createCategory(payload: Partial<Category>, onSuccess?: () => void): void {
        this.categoryService.create(payload).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Catégorie ajoutée avec succès');
                this.loadCategories();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || "Erreur lors de l'ajout de la catégorie";
                this.toastService.error('Erreur', msg);
            }
        });
    }

    /**
     * Updates an existing category and refreshes the categories list upon success.
     */
    updateCategory(id: number, payload: Partial<Category>, onSuccess?: () => void): void {
        this.categoryService.update(id, payload).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Catégorie modifiée avec succès');
                this.loadCategories();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la modification de la catégorie';
                this.toastService.error('Erreur', msg);
            }
        });
    }

    /**
     * Deletes a category and refreshes the categories list upon success.
     */
    deleteCategory(id: number, onSuccess?: () => void): void {
        this.categoryService.delete(id).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Catégorie supprimée avec succès');
                this.loadCategories();
                onSuccess?.();
            },
            error: (err) => {
                const msg = err?.error?.message || 'Erreur lors de la suppression de la catégorie';
                this.toastService.error('Erreur', msg);
            }
        });
    }
}
