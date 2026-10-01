import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { LoaderStore } from '@/app/core/ui/loader.store';
import { StoreHeaderComponent } from '../store-header/store-header.component';
import { StoreFooterComponent } from '../store-footer/store-footer.component';
import { TopProgressBarComponent } from '../top-progress-bar/top-progress-bar.component';
import { LoaderOverlayComponent } from '../loader-overlay/loader-overlay.component';

@Component({
    selector: 'app-main-layout',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        ToastModule,
        ConfirmDialogModule,
        StoreHeaderComponent,
        StoreFooterComponent,
        TopProgressBarComponent,
        LoaderOverlayComponent
    ],
    templateUrl: './main-layout.component.html',
    styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
    readonly loader = inject(LoaderStore);
    private readonly router = inject(Router);

    readonly isHome = signal<boolean>(this.checkIfHome(this.router.url));

    constructor() {
        this.router.events
            .pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((event) => {
                this.isHome.set(this.checkIfHome(event.urlAfterRedirects || event.url));
            });
    }

    private checkIfHome(url: string): boolean {
        const cleanUrl = (url || '').split('?')[0].split('#')[0];
        return cleanUrl === '/' || cleanUrl === '';
    }
}

