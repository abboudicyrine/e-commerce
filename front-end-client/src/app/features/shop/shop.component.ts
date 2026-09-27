import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { CatalogService } from './services/catalog.service';
import { CatalogProduct } from './models/catalog-product.model';
import { Category } from './models/category.model';
import { ToastService } from '@/app/core/ui/toast.service';

@Component({
    selector: 'app-shop',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        TagModule,
        EmptyStateComponent,
        ProductCardComponent
    ],
    templateUrl: './shop.component.html',
    styleUrl: './shop.component.scss'
})
export class ShopComponent implements OnInit {
    private readonly catalogService = inject(CatalogService);
    private readonly toastService = inject(ToastService);

    categories = signal<Category[]>([]);
    products = signal<CatalogProduct[]>([]);
    selectedCategoryId = signal<number | null>(null);
    searchQuery = signal<string>('');
    isLoading = signal<boolean>(false);

    filteredProducts = computed(() => {
        const catId = this.selectedCategoryId();
        const query = this.searchQuery().trim().toLowerCase();

        return this.products().filter((product) => {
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

    ngOnInit(): void {
        this.loadCatalog();
    }

    loadCatalog(): void {
        this.isLoading.set(true);

        this.catalogService.getCategories().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    this.categories.set(res.data);
                }
            },
            error: () => {
                this.toastService.error('Erreur', 'Impossible de charger les catégories');
            }
        });

        this.catalogService.getProducts().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    this.products.set(res.data);
                }
                this.isLoading.set(false);
            },
            error: () => {
                this.isLoading.set(false);
                this.toastService.error('Erreur', 'Impossible de charger les produits de la boutique');
            }
        });
    }

    selectCategory(categoryId: number | null): void {
        this.selectedCategoryId.set(categoryId);
    }

    onSearchChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.searchQuery.set(input?.value ?? '');
    }

    resetFilters(): void {
        this.selectedCategoryId.set(null);
        this.searchQuery.set('');
    }
}
