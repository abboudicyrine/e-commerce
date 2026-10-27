import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CatalogProduct } from '../../models/catalog-product.model';
import { CatalogService } from '../../services/catalog.service';
import { MoneyFormatPipe, formatMoney } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';

@Component({
    selector: 'app-product-card',
    standalone: true,
    imports: [CommonModule, RouterModule, MoneyFormatPipe, MediaUrlPipe],
    templateUrl: './product-card.component.html',
    styleUrl: './product-card.component.scss'
})
export class ProductCardComponent {
    private readonly catalogService = inject(CatalogService);

    @Input({ required: true }) product!: CatalogProduct;

    readonly imageFailed = signal<boolean>(false);
    readonly secondaryImageFailed = signal<boolean>(false);

    get isAvailable(): boolean {
        return (this.product?.stockQuantity ?? 0) > 0;
    }

    get hasValidImage(): boolean {
        return !!this.product?.mainImageUrl && !this.imageFailed();
    }

    get secondaryImageUrl(): string | null {
        if (this.secondaryImageFailed()) {
            return null;
        }
        if (this.product?.secondaryImageUrl) {
            return this.product.secondaryImageUrl;
        }
        if (this.product?.images && this.product.images.length > 1) {
            return this.product.images[1];
        }
        return null;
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

    onSecondaryImageError(): void {
        this.secondaryImageFailed.set(true);
    }
}
