import { Component, EventEmitter, Output, inject, model, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService } from 'primeng/api';

import { ToastService } from '@/app/core/ui/toast.service';
import { StatusBadgeComponent } from '@/app/shared/components/status-badge/status-badge.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { Order, OrderStatus, getTotalArticleCount, formatOrderReference } from '../../models/order.model';
import { OrdersStore } from '../../store/orders.store';

@Component({
    selector: 'app-order-details',
    standalone: true,
    imports: [
        CommonModule,
        DialogModule,
        ButtonModule,
        TagModule,
        TableModule,
        TooltipModule,
        MoneyFormatPipe,
        StatusBadgeComponent
    ],
    templateUrl: './order-details.component.html',
    styleUrl: './order-details.component.scss'
})
export class OrderDetailsComponent {
    private readonly router = inject(Router);
    private readonly ordersStore = inject(OrdersStore);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);

    // Two-way bindings (Signals)
    visible = model<boolean>(false);
    order = model<Order | null>(null);

    @Output() orderUpdated = new EventEmitter<Order>();

    loading = signal<boolean>(false);

    getTotalArticles(order?: Order | null): number {
        return getTotalArticleCount(order?.items);
    }

    getOrderReference(order?: Order | null): string {
        return formatOrderReference(order);
    }

    getStatusSeverity(status?: OrderStatus): 'warn' | 'success' | 'danger' | 'info' {
        switch (status) {
            case 'CONFIRMED':
                return 'success';
            case 'DELIVERED':
                return 'info';
            case 'CANCELLED':
                return 'danger';
            case 'PENDING':
            default:
                return 'warn';
        }
    }

    getStatusLabel(status?: OrderStatus): string {
        switch (status) {
            case 'CONFIRMED':
                return 'Confirmée';
            case 'DELIVERED':
                return 'Livrée';
            case 'CANCELLED':
                return 'Annulée';
            case 'PENDING':
            default:
                return 'En attente';
        }
    }

    getStatusIcon(status?: OrderStatus): string {
        switch (status) {
            case 'CONFIRMED':
                return 'pi pi-check-circle';
            case 'DELIVERED':
                return 'pi pi-truck';
            case 'CANCELLED':
                return 'pi pi-times-circle';
            case 'PENDING':
            default:
                return 'pi pi-clock';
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
            header: "Annulation de commande",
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
