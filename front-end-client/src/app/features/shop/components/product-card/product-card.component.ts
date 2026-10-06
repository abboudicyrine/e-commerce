import { Component, Input, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { CatalogProduct } from '../../models/catalog-product.model';
import { CatalogService } from '../../services/catalog.service';
import { MoneyFormatPipe, formatMoney } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';

@Component({
    selector: 'app-product-card',
    standalone: true,
    imports: [CommonModule, RouterModule, TagModule, ButtonModule, TooltipModule, MoneyFormatPipe, MediaUrlPipe],
    templateUrl: './product-card.component.html',
    styleUrl: './product-card.component.scss'
})
export class ProductCardComponent {
    private readonly catalogService = inject(CatalogService);

    @Input({ required: true }) product!: CatalogProduct;

    imageFailed = signal<boolean>(false);

    get isAvailable(): boolean {
        return (this.product?.stockQuantity ?? 0) > 0;
    }

    get hasValidImage(): boolean {
        return !!this.product?.mainImageUrl && !this.imageFailed();
    }

    get resolvedImageUrl(): string {
        return this.catalogService.getImageUrl(this.product?.mainImageUrl);
    }

    get formattedPrice(): string {
        return formatMoney(this.product?.price);
    }

    get productLink(): string[] {
        return ['/products', this.product?.slug || String(this.product?.id)];
    }

    onImageError(): void {
        this.imageFailed.set(true);
    }
}
