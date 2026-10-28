import { Component, DestroyRef, HostListener, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LayoutService } from '@/app/layout/service/layout.service';
import { CartStore } from '@/app/features/cart/store/cart.store';
import { CatalogStore } from '@/app/features/shop/store/catalog.store';
import { CatalogService } from '@/app/features/shop/services/catalog.service';
import { Category } from '@/app/features/shop/models/category.model';

@Component({
    selector: 'app-store-header',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './store-header.component.html',
    styleUrl: './store-header.component.scss'
})
export class StoreHeaderComponent implements OnInit {
    readonly layoutService = inject(LayoutService);
    readonly cartService = inject(CartStore);
    readonly catalogStore = inject(CatalogStore);
    private readonly catalogService = inject(CatalogService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    readonly isScrolled = signal<boolean>(false);
    readonly isHomePage = signal<boolean>(this.checkIfHome(this.router.url));
    readonly categories = signal<Category[]>([]);
    readonly isLoadingCategories = signal<boolean>(false);

    // Slide-out Navigation Drawer State
    readonly isDrawerOpen = signal<boolean>(false);
    readonly activeNavLevel = signal<'main' | 'collection'>('main');
    private lastFocusedElement: HTMLElement | null = null;

    // Search presentation state
    readonly isSearchOpen = signal<boolean>(false);
    readonly searchQuery = signal<string>('');

    // Cart animation feedback
    readonly cartBump = signal<boolean>(false);

    readonly isOverlayMode = computed(() => this.isHomePage() && !this.isScrolled());

    constructor() {
        // Automatically close drawer & search on route changes & update route state
        this.router.events
            .pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((event) => {
                this.isHomePage.set(this.checkIfHome(event.urlAfterRedirects || event.url));
                this.closeDrawer();
                this.closeSearch();
            });

        // Lock background scroll when navigation drawer is open
        effect(() => {
            const open = this.isDrawerOpen();
            if (typeof document !== 'undefined') {
                if (open) {
                    document.body.style.overflow = 'hidden';
                } else {
                    document.body.style.overflow = '';
                }
            }
        });

        // Discreet cart badge bounce when items count increases
        let prevCount = this.cartService.totalItems();
        effect(() => {
            const count = this.cartService.totalItems();
            if (count > prevCount && count > 0) {
                this.cartBump.set(true);
                setTimeout(() => this.cartBump.set(false), 360);
            }
            prevCount = count;
        });

        // Cleanup on destroy
        this.destroyRef.onDestroy(() => {
            if (typeof document !== 'undefined') {
                document.body.style.overflow = '';
            }
        });
    }

    ngOnInit(): void {
        this.loadCategories();
    }

    loadCategories(): void {
        this.isLoadingCategories.set(true);
        this.catalogService.getCategories().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    const activeCats = res.data.filter((cat) => cat.active !== false);
                    this.categories.set(activeCats);
                }
                this.isLoadingCategories.set(false);
            },
            error: () => {
                this.isLoadingCategories.set(false);
            }
        });
    }

    private checkIfHome(url: string): boolean {
        const cleanUrl = (url || '').split('?')[0].split('#')[0];
        return cleanUrl === '/' || cleanUrl === '';
    }

    @HostListener('window:scroll')
    onWindowScroll(): void {
        this.isScrolled.set(window.scrollY > 40);
    }

    @HostListener('window:keydown.escape')
    onEscapeKey(): void {
        if (this.isSearchOpen()) {
            this.closeSearch();
            return;
        }
        if (this.isDrawerOpen()) {
            if (this.activeNavLevel() === 'collection') {
                this.backToMainMenu();
            } else {
                this.closeDrawer();
            }
        }
    }

    toggleDarkMode(): void {
        this.layoutService.toggleDarkMode();
    }

    // ------------------------------------------------------------------------
    // Slide-Out Navigation Drawer Handlers
    // ------------------------------------------------------------------------
    openDrawer(triggerEl?: EventTarget | null): void {
        if (triggerEl instanceof HTMLElement) {
            this.lastFocusedElement = triggerEl;
        }
        this.activeNavLevel.set('main');
        this.isDrawerOpen.set(true);
        this.layoutService.mobileMenuOpen.set(false);
    }

    closeDrawer(): void {
        this.isDrawerOpen.set(false);
        this.activeNavLevel.set('main');
        if (this.lastFocusedElement) {
            this.lastFocusedElement.focus();
            this.lastFocusedElement = null;
        }
    }

    openCollectionSubmenu(): void {
        this.activeNavLevel.set('collection');
    }

    backToMainMenu(): void {
        this.activeNavLevel.set('main');
    }

    navigateToAllCollection(event?: Event): void {
        if (event) {
            event.preventDefault();
        }
        this.closeDrawer();
        this.router.navigate(['/shop']);
    }

    navigateToCategory(category: Category, event?: Event): void {
        if (event) {
            event.preventDefault();
        }
        this.closeDrawer();
        this.router.navigate(['/shop'], {
            queryParams: { category: category.slug }
        });
    }

    formatCategoryName(name: string): string {
        if (!name) return '';
        // If entirely uppercase (e.g. "SACS"), convert to sentence case ("Sacs")
        if (name === name.toUpperCase()) {
            return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
        }
        return name;
    }

    isCategoryActive(category: Category): boolean {
        const currentUrl = this.router.url;
        if (!currentUrl.startsWith('/shop')) {
            return false;
        }
        const [_, queryString] = currentUrl.split('?');
        if (!queryString) {
            return false;
        }
        const params = new URLSearchParams(queryString);
        const catParam = params.get('category');
        const catIdParam = params.get('categoryId');
        if (catParam) {
            return (
                catParam.toLowerCase() === category.slug?.toLowerCase() ||
                catParam.toLowerCase() === category.name?.toLowerCase()
            );
        }
        if (catIdParam) {
            return catIdParam === String(category.id);
        }
        return false;
    }

    isAllCollectionActive(): boolean {
        const currentUrl = this.router.url;
        if (!currentUrl.startsWith('/shop')) {
            return false;
        }
        const [_, queryString] = currentUrl.split('?');
        if (!queryString) {
            return true;
        }
        const params = new URLSearchParams(queryString);
        return !params.has('category') && !params.has('categoryId');
    }

    // ------------------------------------------------------------------------
    // Search Presentation Interactions
    // ------------------------------------------------------------------------
    toggleSearch(): void {
        this.isSearchOpen.update((open) => !open);
        if (this.isSearchOpen()) {
            this.searchQuery.set(this.catalogStore.searchQuery() || '');
        }
    }

    openSearch(): void {
        this.isSearchOpen.set(true);
        this.searchQuery.set(this.catalogStore.searchQuery() || '');
    }

    closeSearch(): void {
        this.isSearchOpen.set(false);
    }

    clearSearchInput(): void {
        this.searchQuery.set('');
        if (this.router.url.startsWith('/shop')) {
            this.catalogStore.setSearchQuery('');
        }
    }

    onSearchSubmit(event?: Event): void {
        if (event) {
            event.preventDefault();
        }
        const query = this.searchQuery().trim();
        this.catalogStore.setSearchQuery(query);
        this.closeSearch();
        if (!this.router.url.startsWith('/shop')) {
            this.router.navigate(['/shop']);
        }
    }
}
