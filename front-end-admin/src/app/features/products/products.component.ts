import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';

@Component({
    selector: 'app-products',
    standalone: true,
    imports: [CommonModule, PageHeaderComponent, EmptyStateComponent],
    templateUrl: './products.component.html',
    styleUrl: './products.component.scss'
})
export class ProductsComponent {}
