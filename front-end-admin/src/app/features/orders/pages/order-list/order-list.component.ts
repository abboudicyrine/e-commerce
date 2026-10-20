import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ConfirmationService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '@/app/shared/components/status-badge/status-badge.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { OrdersStore } from '../../store/orders.store';
import { Order, formatArticleCount, getTotalArticleCount } from '../../models/order.model';
import { OrderDetailsComponent } from '../../components/order-details/order-details.component';

@Component({
    selector: 'app-order-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        SelectModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        PageHeaderComponent,
        OrderDetailsComponent,
        MoneyFormatPipe,
        StatusBadgeComponent
    ],
    templateUrl: './order-list.component.html',
    styleUrl: './order-list.component.scss'
})
export class OrderListComponent implements OnInit {
    readonly store = inject(OrdersStore);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // Readonly signals delegated from OrdersStore
    readonly orders = this.store.orders;
    readonly selectedStatus = this.store.selectedStatus;
    readonly loading = this.store.loading;
    readonly displayedOrders = this.store.displayedOrders;

    // Real KPI counts from OrdersStore
    readonly totalCount = this.store.totalOrdersCount;
    readonly pendingCount = this.store.pendingOrdersCount;
    readonly confirmedCount = this.store.confirmedOrdersCount;
    readonly deliveredCount = this.store.deliveredOrdersCount;
    readonly cancelledCount = this.store.cancelledOrdersCount;

    // Local UI state for details dialog
    readonly selectedOrder = signal<Order | null>(null);
    readonly detailsDialogVisible = signal<boolean>(false);

    readonly statusOptions = [
        { label: 'Toutes les commandes', value: 'ALL' },
        { label: 'En attente', value: 'PENDING' },
        { label: 'Confirmées', value: 'CONFIRMED' },
        { label: 'Livrées', value: 'DELIVERED' },
        { label: 'Annulées', value: 'CANCELLED' }
    ];

    ngOnInit(): void {
        this.loadOrders();
        this.listenToQueryParams();
    }

    private listenToQueryParams(): void {
        this.route.queryParams
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params) => {
                const orderIdStr = params['orderId'];
                if (orderIdStr) {
                    const targetId = Number(orderIdStr);
                    const found = this.orders().find((o) => o.id === targetId);
                    if (found) {
                        this.openDetails(found);
                    }
                }
            });
    }

    loadOrders(): void {
        this.store.loadOrders((list) => {
            const orderIdStr = this.route.snapshot.queryParamMap.get('orderId');
            if (orderIdStr) {
                const targetId = Number(orderIdStr);
                const found = list.find((o) => o.id === targetId);
                if (found) {
                    this.openDetails(found);
                }
            }
        });
    }

    onStatusChange(status: string): void {
        this.store.setSelectedStatus(status);
    }

    openDetails(order: Order): void {
        this.selectedOrder.set(order);
        this.detailsDialogVisible.set(true);
    }

    openDocument(order: Order, event?: Event): void {
        if (event) {
            event.stopPropagation();
        }
        this.router.navigate(['/orders', order.id, 'document']);
    }

    onOrderUpdated(updatedOrder: Order): void {
        this.store.updateOrderLocally(updatedOrder);
        this.selectedOrder.set(updatedOrder);
    }

    confirmOrder(order: Order, event?: Event): void {
        if (event) {
            event.stopPropagation();
        }

        if (order.status !== 'PENDING') {
            return;
        }

        this.confirmationService.confirm({
            message: `Confirmer la commande #${order.id} du client "${order.customerName}" ?`,
            header: 'Confirmation de commande',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Confirmer',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-success',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.store.confirmOrder(order.id, (updated) => {
                    this.onOrderUpdated(updated);
                });
            }
        });
    }

    deliverOrder(order: Order, event?: Event): void {
        if (event) {
            event.stopPropagation();
        }

        if (order.status !== 'CONFIRMED') {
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
                this.store.deliverOrder(order.id, (updated) => {
                    this.onOrderUpdated(updated);
                });
            }
        });
    }

    cancelOrder(order: Order, event?: Event): void {
        if (event) {
            event.stopPropagation();
        }

        if (order.status !== 'PENDING') {
            return;
        }

        this.confirmationService.confirm({
            message: `Voulez-vous vraiment annuler la commande #${order.id} ? Cette action est irréversible.`,
            header: 'Annulation de commande',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Annuler la commande',
            rejectLabel: 'Retour',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.store.cancelOrder(order.id, (updated) => {
                    this.onOrderUpdated(updated);
                });
            }
        });
    }

    getTotalArticles(order?: Order | null): number {
        return getTotalArticleCount(order?.items);
    }

    formatArticles(order?: Order | null): string {
        return formatArticleCount(order?.items);
    }

    formatOrderArticles(order?: Order | null): string {
        return formatArticleCount(order?.items);
    }
}
