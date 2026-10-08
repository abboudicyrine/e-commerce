import { Component, OnInit, effect, inject, input, model, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { DialogModule } from 'primeng/dialog';
import { FileUploadModule } from 'primeng/fileupload';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import { ImageModule } from 'primeng/image';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';

import { ToastService } from '@/app/core/ui/toast.service';
import { Product } from '../../models/product.model';
import { ProductImage } from '../../models/product-image.model';
import { ProductImageService } from '../../services/product-image.service';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';

@Component({
    selector: 'app-product-images',
    standalone: true,
    imports: [
        CommonModule,
        DialogModule,
        FileUploadModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        ProgressBarModule,
        ImageModule,
        ConfirmDialogModule,
        MediaUrlPipe
    ],
    templateUrl: './product-images.component.html',
    styleUrl: './product-images.component.scss'
})
export class ProductImagesComponent implements OnInit {
    private readonly productImageService = inject(ProductImageService);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);

    // Inputs & Two-way bindings (Signals)
    visible = model<boolean>(false);
    product = input<Product | null>(null);

    // State signals
    images = signal<ProductImage[]>([]);
    loading = signal<boolean>(false);
    uploading = signal<boolean>(false);

    // Guard against duplicate/concurrent loads and untracked lifecycle
    private loadedProductId: number | null = null;
    private activeLoadingProductId: number | null = null;

    constructor() {
        effect(() => {
            const isVisible = this.visible();
            const productId = this.product()?.id;

            if (isVisible && productId) {
                if (this.loadedProductId !== productId) {
                    this.loadedProductId = productId;
                    untracked(() => {
                        this.loadImages(productId);
                    });
                }
            } else if (!isVisible) {
                this.loadedProductId = null;
                this.activeLoadingProductId = null;
                untracked(() => {
                    this.images.set([]);
                });
            }
        });
    }

    ngOnInit(): void {}

    loadImages(productId: number): void {
        if (this.loading() && this.activeLoadingProductId === productId) {
            return;
        }

        this.loading.set(true);
        this.activeLoadingProductId = productId;

        this.productImageService.getByProduct(productId).subscribe({
            next: (response) => {
                this.images.set(response.data || []);
                this.loading.set(false);
                this.activeLoadingProductId = null;
            },
            error: (err) => {
                this.loading.set(false);
                this.activeLoadingProductId = null;
                const errorMsg = err?.error?.message || 'Erreur lors du chargement des images';
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    async handleUpload(event: any, fileUpload: any): Promise<void> {
        const currentProduct = this.product();
        if (!currentProduct?.id) {
            return;
        }

        const files: File[] = event.files;
        if (!files || files.length === 0) {
            return;
        }

        this.uploading.set(true);
        let successCount = 0;

        for (const file of files) {
            try {
                await firstValueFrom(this.productImageService.upload(currentProduct.id, file));
                successCount++;
            } catch (err: any) {
                console.error('Error uploading file:', file.name, err);
                const errorMsg = err?.error?.message || `Échec du téléversement de ${file.name}`;
                this.toastService.error('Erreur téléversement', errorMsg);
            }
        }

        if (fileUpload) {
            fileUpload.clear();
        }

        this.uploading.set(false);

        if (successCount > 0) {
            const msg = successCount === 1 ? 'Image ajoutée avec succès' : `${successCount} images ajoutées avec succès`;
            this.toastService.success('Succès', msg);
            this.loadImages(currentProduct.id);
        }
    }

    setMainImage(image: ProductImage): void {
        const currentProduct = this.product();
        if (!currentProduct?.id || image.mainImage) {
            return;
        }

        this.productImageService.setMainImage(currentProduct.id, image.id).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Image définie comme principale');
                this.loadImages(currentProduct.id!);
            },
            error: (err) => {
                const errorMsg = err?.error?.message || "Erreur lors de la mise à jour de l'image principale";
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    moveUp(image: ProductImage): void {
        const currentProduct = this.product();
        if (!currentProduct?.id) {
            return;
        }

        this.productImageService.moveUp(currentProduct.id, image.id).subscribe({
            next: (response) => {
                this.images.set(response.data || []);
                this.toastService.success('Succès', 'Ordre des images mis à jour');
            },
            error: (err) => {
                const errorMsg = err?.error?.message || "Erreur lors de la modification de l'ordre";
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    moveDown(image: ProductImage): void {
        const currentProduct = this.product();
        if (!currentProduct?.id) {
            return;
        }

        this.productImageService.moveDown(currentProduct.id, image.id).subscribe({
            next: (response) => {
                this.images.set(response.data || []);
                this.toastService.success('Succès', 'Ordre des images mis à jour');
            },
            error: (err) => {
                const errorMsg = err?.error?.message || "Erreur lors de la modification de l'ordre";
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    confirmDelete(image: ProductImage): void {
        const currentProduct = this.product();
        if (!currentProduct?.id) {
            return;
        }

        this.confirmationService.confirm({
            message: 'Voulez-vous vraiment supprimer cette image ?',
            header: 'Confirmation de suppression',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Supprimer',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.productImageService.deleteImage(currentProduct.id!, image.id).subscribe({
                    next: () => {
                        this.toastService.success('Succès', 'Image supprimée avec succès');
                        this.loadImages(currentProduct.id!);
                    },
                    error: (err) => {
                        const errorMsg = err?.error?.message || "Erreur lors de la suppression de l'image";
                        this.toastService.error('Erreur', errorMsg);
                    }
                });
            }
        });
    }

    getImageUrl(image: ProductImage): string {
        return this.productImageService.getImageUrl(image.url);
    }

    close(): void {
        this.visible.set(false);
    }
}
