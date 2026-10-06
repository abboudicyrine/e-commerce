import { Component, Input, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductImage } from '../../models/product-image.model';
import { ProductDetailService } from '../../services/product-detail.service';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';

@Component({
    selector: 'app-product-gallery',
    standalone: true,
    imports: [CommonModule, MediaUrlPipe],
    templateUrl: './product-gallery.component.html',
    styleUrl: './product-gallery.component.scss'
})
export class ProductGalleryComponent {
    private readonly productService = inject(ProductDetailService);

    @Input() images: ProductImage[] = [];
    @Input() productName: string = '';
    @Input() fallbackImageUrl: string | null = null;

    selectedImageId = signal<number | null>(null);
    failedImageIds = signal<Set<number>>(new Set());
    mainImageFailed = signal<boolean>(false);

    readonly currentImage = computed(() => {
        const list = this.images;
        if (!list || list.length === 0) {
            return null;
        }

        const selectedId = this.selectedImageId();
        if (selectedId !== null) {
            const found = list.find((img) => img.id === selectedId);
            if (found) return found;
        }

        const mainImg = list.find((img) => img.mainImage);
        if (mainImg) return mainImg;

        return list[0];
    });

    get currentImageUrl(): string {
        const current = this.currentImage();
        if (current) {
            return this.productService.getImageUrl(current.url);
        }
        if (this.fallbackImageUrl) {
            return this.productService.getImageUrl(this.fallbackImageUrl);
        }
        return '';
    }

    get hasValidMainImage(): boolean {
        return !!this.currentImageUrl && !this.mainImageFailed();
    }

    resolveUrl(url: string): string {
        return this.productService.getImageUrl(url);
    }

    selectImage(img: ProductImage): void {
        this.selectedImageId.set(img.id);
        this.mainImageFailed.set(false);
    }

    onMainImageError(): void {
        const current = this.currentImage();
        if (current) {
            this.failedImageIds.update((set) => new Set(set).add(current.id));
        }
        this.mainImageFailed.set(true);
    }

    onThumbnailError(imgId: number): void {
        this.failedImageIds.update((set) => new Set(set).add(imgId));
    }

    isThumbnailFailed(imgId: number): boolean {
        return this.failedImageIds().has(imgId);
    }

    isSelected(img: ProductImage): boolean {
        const current = this.currentImage();
        return current?.id === img.id;
    }
}
