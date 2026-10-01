import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductCardComponent } from '../shop/components/product-card/product-card.component';
import { CatalogService } from '../shop/services/catalog.service';
import { CatalogProduct } from '../shop/models/catalog-product.model';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, RouterModule, ProductCardComponent],
    templateUrl: './home.component.html',
    styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
    private readonly catalogService = inject(CatalogService);

    // Media states
    readonly videoLoaded = signal<boolean>(false);
    readonly videoError = signal<boolean>(false);
    readonly imageErrors = signal<Record<string, boolean>>({});

    // Signatures catalog state
    readonly signatureProducts = signal<CatalogProduct[]>([]);
    readonly loadingSignatures = signal<boolean>(false);

    ngOnInit(): void {
        this.loadSignatureProducts();
    }

    private loadSignatureProducts(): void {
        this.loadingSignatures.set(true);
        this.catalogService.getProducts().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    // Maximum 4 products for luxury desktop layout
                    this.signatureProducts.set(res.data.slice(0, 4));
                }
                this.loadingSignatures.set(false);
            },
            error: () => {
                this.loadingSignatures.set(false);
            }
        });
    }

    onVideoLoaded(): void {
        this.videoLoaded.set(true);
    }

    onVideoError(): void {
        this.videoError.set(true);
    }

    onEditorialImageError(key: string): void {
        this.imageErrors.update((prev) => ({ ...prev, [key]: true }));
    }

    onImageError(key: string): void {
        this.onEditorialImageError(key);
    }

    isImageFailed(key: string): boolean {
        return !!this.imageErrors()[key];
    }
}
