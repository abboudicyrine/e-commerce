import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { LayoutService } from '@/app/layout/service/layout.service';
import { CartService } from '@/app/features/cart/services/cart.service';

@Component({
    selector: 'app-store-header',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, DrawerModule],
    templateUrl: './store-header.component.html',
    styleUrl: './store-header.component.scss'
})
export class StoreHeaderComponent {
    readonly layoutService = inject(LayoutService);
    readonly cartService = inject(CartService);
    private readonly router = inject(Router);

    readonly isScrolled = signal<boolean>(false);
    readonly isHomePage = signal<boolean>(this.checkIfHome(this.router.url));

    readonly isOverlayMode = computed(() => this.isHomePage() && !this.isScrolled());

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
    }
}

