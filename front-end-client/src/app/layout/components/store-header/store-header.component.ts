import { Component, HostListener, inject, signal } from '@angular/core';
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

    isScrolled = signal<boolean>(false);

    constructor() {
        // Automatically close mobile menu on route changes
        this.router.events
            .pipe(
                filter((event) => event instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe(() => {
                this.closeMobileMenu();
            });
    }

    @HostListener('window:scroll')
    onWindowScroll(): void {
        this.isScrolled.set(window.scrollY > 20);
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
