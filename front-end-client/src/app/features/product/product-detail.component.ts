import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';

@Component({
    selector: 'app-product-detail',
    standalone: true,
    imports: [CommonModule, RouterModule, PageHeaderComponent, EmptyStateComponent],
    templateUrl: './product-detail.component.html',
    styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent {
    private readonly route = inject(ActivatedRoute);
    readonly slug = this.route.snapshot.paramMap.get('slug') ?? '';
}
