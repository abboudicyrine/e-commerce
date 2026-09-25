import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { BadgeModule } from 'primeng/badge';
import { LayoutService } from '@/app/layout/service/layout.service';

@Component({
    selector: 'app-store-header',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, DrawerModule, BadgeModule],
    templateUrl: './store-header.component.html',
    styleUrl: './store-header.component.scss'
})
export class StoreHeaderComponent {
    readonly layoutService = inject(LayoutService);

    isScrolled = signal<boolean>(false);
    cartItemCount = signal<number>(0);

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
