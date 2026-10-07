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
    readonly selectedStatus = signal<string>('ALL');
    readonly loading = this.store.loading;
    readonly displayedOrders = this.store.displayedOrders;

    // Local UI state for details dialog
    readonly selectedOrder = signal<Order | null>(null);
    readonly detailsDialogVisible = signal<boolean>(false);

    readonly statusOptions = [
        { label: 'Tous les statuts', value: 'ALL' },
        { label: 'En attente', value: 'PENDING' },
        { label: 'Confirmée', value: 'CONFIRMED' },
        { label: 'Annulée', value: 'CANCELLED' }
    ];

    constructor() {
        const origSet = this.selectedStatus.set.bind(this.selectedStatus);
        this.selectedStatus.set = (val: string) => {
            origSet(val);
            this.store.setSelectedStatus(val);
        };
    }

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
            message: `Confirmer la commande #${order.id} du client "${order.customerName}" ? Le stock sera débité.`,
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
