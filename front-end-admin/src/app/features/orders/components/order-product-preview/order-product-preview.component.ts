import { Component, computed, effect, input, model, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';
import { OrderItem } from '../../models/order.model';
import { Product } from '@/app/features/products/models/product.model';
import { ProductImage } from '@/app/features/products/models/product-image.model';

@Component({
    selector: 'app-order-product-preview',
    standalone: true,
    imports: [
        CommonModule,
        DialogModule,
        ButtonModule,
        TagModule,
        MoneyFormatPipe,
        MediaUrlPipe
    ],
    templateUrl: './order-product-preview.component.html',
    styleUrl: './order-product-preview.component.scss'
})
export class OrderProductPreviewComponent {
    // Two-way dialog visibility binding
    visible = model<boolean>(false);

    // Inputs
    item = input<OrderItem | null>(null);
    product = input<Product | null>(null);
    images = input<ProductImage[]>([]);
    loading = input<boolean>(false);

    // Active image selection & error handling
    readonly selectedImageId = signal<number | null>(null);
    readonly mainImageFailed = signal<boolean>(false);

    constructor() {
        // Reset local selection when item changes or dialog visibility toggles
        effect(() => {
            this.item();
            this.visible();
            untracked(() => {
                this.selectedImageId.set(null);
                this.mainImageFailed.set(false);
            });
        });
    }

    // Resolves active image URL (custom selection, or main image, or first available)
    readonly activeImageUrl = computed<string | null>(() => {
        if (this.mainImageFailed()) {
            return null;
        }
        const imgList = this.images();
        if (!imgList || imgList.length === 0) {
            return null;
        }

        const explicitId = this.selectedImageId();
        if (explicitId) {
            const found = imgList.find((img) => img.id === explicitId);
            if (found) {
                return found.url;
            }
        }

        const main = imgList.find((img) => img.mainImage) || imgList[0];
        return main ? main.url : null;
    });

    selectImage(image: ProductImage): void {
        this.selectedImageId.set(image.id);
        this.mainImageFailed.set(false);
    }

    onImageError(): void {
        this.mainImageFailed.set(true);
    }

    close(): void {
        this.visible.set(false);
    }
}
