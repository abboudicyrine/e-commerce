import { Component, EventEmitter, Output, effect, inject, model, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService } from 'primeng/api';

import { ToastService } from '@/app/core/ui/toast.service';
import { StatusBadgeComponent } from '@/app/shared/components/status-badge/status-badge.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';
import { Order, OrderItem, OrderStatus, getTotalArticleCount, formatOrderReference } from '../../models/order.model';
import { OrdersStore } from '../../store/orders.store';
import { ProductService } from '@/app/features/products/services/product.service';
import { ProductImageService } from '@/app/features/products/services/product-image.service';
import { Product } from '@/app/features/products/models/product.model';
import { ProductImage } from '@/app/features/products/models/product-image.model';
import { OrderProductPreviewComponent } from '../order-product-preview/order-product-preview.component';

@Component({
    selector: 'app-order-details',
    standalone: true,
    imports: [
        CommonModule,
        DialogModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        MoneyFormatPipe,
        MediaUrlPipe,
        StatusBadgeComponent,
        OrderProductPreviewComponent
    ],
    templateUrl: './order-details.component.html',
    styleUrl: './order-details.component.scss'
})
export class OrderDetailsComponent {
    private readonly router = inject(Router);
    private readonly ordersStore = inject(OrdersStore);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);
    private readonly productService = inject(ProductService);
    private readonly productImageService = inject(ProductImageService);

    // Two-way bindings (Signals)
    visible = model<boolean>(false);
    order = model<Order | null>(null);

    @Output() orderUpdated = new EventEmitter<Order>();

    // Operational loading state
    loading = signal<boolean>(false);

    // Accordions collapsed by default
    readonly customerOpen = signal<boolean>(false);
    readonly productsOpen = signal<boolean>(false);

    // Product Preview State
    readonly productPreviewVisible = signal<boolean>(false);
    readonly selectedItemForPreview = signal<OrderItem | null>(null);
    readonly selectedProductDetails = signal<Product | null>(null);
    readonly selectedProductImages = signal<ProductImage[]>([]);
    readonly loadingPreviewDetails = signal<boolean>(false);

    // In-memory caching to prevent duplicate API requests & avoid HTTP loops
    private readonly productDetailsCache = new Map<number, Product>();
    private readonly productImagesCache = new Map<number, ProductImage[]>();
    private readonly inFlightImageRequests = new Set<number>();
    private readonly inFlightProductRequests = new Set<number>();

    // Synchronous thumbnail map for template binding (zero template-triggered HTTP requests)
    readonly thumbnails = signal<Record<number, string | null>>({});

    constructor() {
        // Reset accordion states when a new order is received or dialog is closed
        effect(() => {
            const currentOrder = this.order();
            const isVisible = this.visible();
            if (!isVisible || currentOrder) {
                untracked(() => {
                    this.customerOpen.set(false);
                    this.productsOpen.set(false);
                    this.productPreviewVisible.set(false);
                    this.selectedItemForPreview.set(null);
                });
            }
        });
    }

    getTotalArticles(order?: Order | null): number {
        return getTotalArticleCount(order?.items);
    }

    getOrderReference(order?: Order | null): string {
        return formatOrderReference(order);
    }

    toggleCustomer(): void {
        this.customerOpen.update((v) => !v);
    }

    toggleProducts(): void {
        const next = !this.productsOpen();
        this.productsOpen.set(next);
        if (next) {
            this.loadThumbnails();
        }
    }

    loadThumbnails(): void {
        const items = this.order()?.items || [];
        for (const item of items) {
            if (!item.productId) {
                continue;
            }

            const productId = item.productId;

            // Check if already in synchronous thumbnail map
            if (this.thumbnails()[productId] !== undefined) {
                continue;
            }

            // Check if already in product images cache
            if (this.productImagesCache.has(productId)) {
                const cachedImages = this.productImagesCache.get(productId)!;
                const main = cachedImages.find((i) => i.mainImage) || cachedImages[0];
                this.thumbnails.update((m) => ({ ...m, [productId]: main?.url || null }));
                continue;
            }

            // Guard against duplicate in-flight requests
            if (this.inFlightImageRequests.has(productId)) {
                continue;
            }

            this.inFlightImageRequests.add(productId);
            this.productImageService.getByProduct(productId).subscribe({
                next: (res) => {
                    const imgs = res.data || [];
                    this.productImagesCache.set(productId, imgs);
                    const main = imgs.find((i) => i.mainImage) || imgs[0];
                    this.thumbnails.update((m) => ({ ...m, [productId]: main?.url || null }));
                    this.inFlightImageRequests.delete(productId);
                },
                error: () => {
                    this.thumbnails.update((m) => ({ ...m, [productId]: null }));
                    this.inFlightImageRequests.delete(productId);
                }
            });
        }
    }

    getThumbnailUrl(productId: number): string | null {
        return this.thumbnails()[productId] || null;
    }

    onThumbnailError(productId: number): void {
        this.thumbnails.update((m) => ({ ...m, [productId]: null }));
    }

    openProductPreview(item: OrderItem): void {
        this.selectedItemForPreview.set(item);
        this.productPreviewVisible.set(true);

        const productId = item.productId;
        if (!productId) {
            this.selectedProductDetails.set(null);
            this.selectedProductImages.set([]);
            return;
        }

        // 1. Resolve product images from cache or single request
        if (this.productImagesCache.has(productId)) {
            this.selectedProductImages.set(this.productImagesCache.get(productId)!);
        } else if (!this.inFlightImageRequests.has(productId)) {
            this.inFlightImageRequests.add(productId);
            this.productImageService.getByProduct(productId).subscribe({
                next: (res) => {
                    const imgs = res.data || [];
                    this.productImagesCache.set(productId, imgs);
                    this.selectedProductImages.set(imgs);
                    this.inFlightImageRequests.delete(productId);
                },
                error: () => {
                    this.selectedProductImages.set([]);
                    this.inFlightImageRequests.delete(productId);
                }
            });
        }

        // 2. Resolve product details from cache or single request
        if (this.productDetailsCache.has(productId)) {
            this.selectedProductDetails.set(this.productDetailsCache.get(productId)!);
            this.loadingPreviewDetails.set(false);
        } else if (!this.inFlightProductRequests.has(productId)) {
            this.inFlightProductRequests.add(productId);
            this.loadingPreviewDetails.set(true);
            this.selectedProductDetails.set(null);

            this.productService.getById(productId).subscribe({
                next: (res) => {
                    const prod = res.data;
                    if (prod) {
                        this.productDetailsCache.set(productId, prod);
                        this.selectedProductDetails.set(prod);
                    }
                    this.loadingPreviewDetails.set(false);
                    this.inFlightProductRequests.delete(productId);
                },
                error: () => {
                    this.loadingPreviewDetails.set(false);
                    this.inFlightProductRequests.delete(productId);
                }
            });
        }
    }

    confirmOrder(): void {
        const currentOrder = this.order();
        if (!currentOrder || currentOrder.status !== 'PENDING') {
            return;
        }

        this.confirmationService.confirm({
            message: `Confirmer la commande #${currentOrder.id} ?`,
            header: 'Confirmation de la commande',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Confirmer la commande',
            rejectLabel: 'Retour',
            acceptButtonStyleClass: 'p-button-success',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.loading.set(true);
                this.ordersStore.confirmOrder(
                    currentOrder.id,
                    (updated) => {
                        this.loading.set(false);
                        this.order.set(updated);
                        this.orderUpdated.emit(updated);
                    },
                    () => {
                        this.loading.set(false);
                    }
                );
            }
        });
    }

    deliverOrder(): void {
        const currentOrder = this.order();
        if (!currentOrder || currentOrder.status !== 'CONFIRMED') {
            return;
        }

        this.confirmationService.confirm({
            message: 'Confirmez-vous que cette commande a été livrée au client ? Cette action entraînera la sortie définitive des articles du stock.',
            header: 'Confirmer la livraison',
            icon: 'pi pi-truck',
            acceptLabel: 'Confirmer la livraison',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-success',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.loading.set(true);
                this.ordersStore.deliverOrder(
                    currentOrder.id,
                    (updated) => {
                        this.loading.set(false);
                        this.order.set(updated);
                        this.orderUpdated.emit(updated);
                    },
                    () => {
                        this.loading.set(false);
                    }
                );
            }
        });
    }

    cancelOrder(): void {
        const currentOrder = this.order();
        if (!currentOrder || currentOrder.status !== 'PENDING') {
            return;
        }

        this.confirmationService.confirm({
            message: `Voulez-vous vraiment annuler la commande #${currentOrder.id} ? Cette action est irréversible.`,
            header: 'Annulation de commande',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Annuler la commande',
            rejectLabel: 'Retour',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.loading.set(true);
                this.ordersStore.cancelOrder(
                    currentOrder.id,
                    (updated) => {
                        this.loading.set(false);
                        this.order.set(updated);
                        this.orderUpdated.emit(updated);
                    },
                    () => {
                        this.loading.set(false);
                    }
                );
            }
        });
    }

    openOrderDocument(): void {
        const currentOrder = this.order();
        if (!currentOrder || !currentOrder.id) {
            return;
        }
        this.close();
        this.router.navigate(['/orders', currentOrder.id, 'document']);
    }

    close(): void {
        this.visible.set(false);
    }
}
