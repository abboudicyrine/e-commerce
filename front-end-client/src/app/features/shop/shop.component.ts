import { Component, DestroyRef, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { CatalogStore } from './store/catalog.store';

@Component({
    selector: 'app-shop',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        EmptyStateComponent,
        ProductCardComponent
    ],
    templateUrl: './shop.component.html',
    styleUrl: './shop.component.scss'
})
export class ShopComponent implements OnInit {
    readonly store = inject(CatalogStore);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // Readonly signals delegated directly from CatalogStore
    readonly categories = this.store.categories;
    readonly products = this.store.products;
    readonly selectedCategoryId = this.store.selectedCategoryId;
    readonly selectedCategory = this.store.selectedCategory;
    readonly searchQuery = this.store.searchQuery;
    readonly isLoading = this.store.loading;
    readonly filteredProducts = this.store.filteredProducts;

    // Derived reactive result count label
    readonly resultCountText = computed<string>(() => {
        const count = this.filteredProducts().length;
        return `${count} ${count > 1 ? 'articles' : 'article'}`;
    });

    // Check if any filter is currently applied
    readonly isFiltered = computed<boolean>(() => {
        return this.selectedCategoryId() !== null || this.searchQuery().trim().length > 0;
    });

    ngOnInit(): void {
        this.store.loadCatalog();
        this.route.queryParams
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params) => {
                this.syncCategoryFromParams(params);
            });
    }

    private syncCategoryFromParams(params: Record<string, any>): void {
        const catParam = params['category'];
        const catIdParam = params['categoryId'];

        if (!catParam && !catIdParam) {
            this.store.selectCategory(null);
            return;
        }

        if (catIdParam) {
            this.store.selectCategory(Number(catIdParam));
            return;
        }

        if (catParam) {
            this.store.syncCategory(catParam);
        }
    }

    selectCategory(categoryId: number | null): void {
        this.store.selectCategory(categoryId);
        const cat = this.categories().find((c) => c.id === categoryId);
        this.router.navigate([], {
            relativeTo: this.route,
            queryParams: cat ? { category: cat.slug } : {},
            replaceUrl: true
        });
    }

    onSearchChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.store.setSearchQuery(input?.value ?? '');
    }

    clearSearch(): void {
        this.store.setSearchQuery('');
    }

    resetFilters(): void {
        this.store.resetFilters();
        this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {},
            replaceUrl: true
        });
    }
}
