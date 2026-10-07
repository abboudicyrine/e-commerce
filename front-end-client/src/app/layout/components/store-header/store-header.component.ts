import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { LayoutService } from '@/app/layout/service/layout.service';
import { CartStore } from '@/app/features/cart/store/cart.store';
import { CatalogService } from '@/app/features/shop/services/catalog.service';
import { Category } from '@/app/features/shop/models/category.model';

@Component({
    selector: 'app-store-header',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, DrawerModule],
    templateUrl: './store-header.component.html',
    styleUrl: './store-header.component.scss'
})
export class StoreHeaderComponent implements OnInit {
    readonly layoutService = inject(LayoutService);
    readonly cartService = inject(CartStore);
    private readonly catalogService = inject(CatalogService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    readonly isScrolled = signal<boolean>(false);
    readonly isHomePage = signal<boolean>(this.checkIfHome(this.router.url));
    readonly categories = signal<Category[]>([]);
    readonly isSubmenuOpen = signal<boolean>(false);
    readonly isLoadingCategories = signal<boolean>(false);

    readonly isOverlayMode = computed(() => this.isHomePage() && !this.isScrolled());

    private hoverTimeout: any = null;

    constructor() {
        // Automatically close mobile menu on route changes & update route state
        this.router.events
            .pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((event) => {
                this.isHomePage.set(this.checkIfHome(event.urlAfterRedirects || event.url));
                this.closeMobileMenu();
                this.isSubmenuOpen.set(false);
            });

        // Lifecycle cleanup for hover timeout
        this.destroyRef.onDestroy(() => {
            if (this.hoverTimeout) {
                clearTimeout(this.hoverTimeout);
                this.hoverTimeout = null;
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
                    // Strictly active categories only, preserving backend ordering
                    const activeCats = res.data.filter((cat) => cat.active !== false);
                    this.categories.set(activeCats);
                }
                this.isLoadingCategories.set(false);
            },
            error: () => {
                // If error occurs, keep menu functional without big spinners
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
        if (this.layoutService.mobileMenuOpen()) {
            this.closeMobileMenu();
        }
    }

    toggleDarkMode(): void {
        this.layoutService.toggleDarkMode();
    }

    toggleMobileMenu(): void {
        this.layoutService.toggleMobileMenu();
    }

    closeMobileMenu(): void {
        this.layoutService.closeMobileMenu();
        this.isSubmenuOpen.set(false);
    }

    toggleSubmenu(event?: Event): void {
        if (event) {
            event.stopPropagation();
        }
        this.isSubmenuOpen.update((open) => !open);
    }

    onCollectionClick(event: MouseEvent): void {
        // On touch / small screens without fine hover, first tap unfolds submenu
        if (this.isMobileView() && !this.isSubmenuOpen() && this.categories().length > 0) {
            event.preventDefault();
            this.isSubmenuOpen.set(true);
            return;
        }

        // On desktop or when already open: navigate to all products in shop
        this.closeMobileMenu();
        this.isSubmenuOpen.set(false);
        this.router.navigate(['/shop']);
    }

    navigateToAllCollection(event?: Event): void {
        if (event) {
            event.preventDefault();
        }
        this.closeMobileMenu();
        this.isSubmenuOpen.set(false);
        this.router.navigate(['/shop']);
    }

    navigateToCategory(category: Category, event?: Event): void {
        if (event) {
            event.preventDefault();
        }
        this.closeMobileMenu();
        this.isSubmenuOpen.set(false);
        this.router.navigate(['/shop'], {
            queryParams: { category: category.slug }
        });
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

    onParentMouseEnter(): void {
        if (!this.isMobileView()) {
            if (this.hoverTimeout) {
                clearTimeout(this.hoverTimeout);
                this.hoverTimeout = null;
            }
            this.isSubmenuOpen.set(true);
        }
    }

    onParentMouseLeave(): void {
        if (!this.isMobileView()) {
            this.hoverTimeout = setTimeout(() => {
                this.isSubmenuOpen.set(false);
            }, 140);
        }
    }

    private isMobileView(): boolean {
        if (typeof window === 'undefined') {
            return false;
        }
        return window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    }
}

