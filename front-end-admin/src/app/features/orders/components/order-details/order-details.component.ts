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
import { Order, OrderStatus, getTotalArticleCount } from '../../models/order.model';
import { OrderService } from '../../services/order.service';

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
    private readonly orderService = inject(OrderService);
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

    getStatusSeverity(status?: OrderStatus): 'warn' | 'success' | 'danger' {
        switch (status) {
            case 'CONFIRMED':
                return 'success';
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
            message: `Confirmer la commande #${currentOrder.id} ? Le stock des articles sera décrémenté.`,
            header: 'Confirmation de la commande',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Confirmer la commande',
            rejectLabel: 'Retour',
            acceptButtonStyleClass: 'p-button-success',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.loading.set(true);
                this.orderService.confirm(currentOrder.id).subscribe({
                    next: (res) => {
                        this.loading.set(false);
                        const updated = res.data;
                        this.order.set(updated);
                        this.orderUpdated.emit(updated);
                        this.toastService.success('Succès', 'Commande confirmée avec succès');
                    },
                    error: (err) => {
                        this.loading.set(false);
                        const errorMsg = err?.error?.message || 'Erreur lors de la confirmation de la commande';
                        this.toastService.error('Erreur', errorMsg);
                    }
                });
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
                this.orderService.cancel(currentOrder.id).subscribe({
                    next: (res) => {
                        this.loading.set(false);
                        const updated = res.data;
                        this.order.set(updated);
                        this.orderUpdated.emit(updated);
                        this.toastService.success('Succès', 'Commande annulée avec succès');
                    },
                    error: (err) => {
                        this.loading.set(false);
                        const errorMsg = err?.error?.message || "Erreur lors de l'annulation de la commande";
                        this.toastService.error('Erreur', errorMsg);
                    }
                });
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
