import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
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
}
