import { Component, OnInit, computed, inject, signal } from '@angular/core';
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

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '@/app/shared/components/status-badge/status-badge.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { ToastService } from '@/app/core/ui/toast.service';
import { OrderService } from '../../services/order.service';
import { Order, OrderStatus, formatArticleCount, getTotalArticleCount } from '../../models/order.model';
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
    private readonly orderService = inject(OrderService);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);

    orders = signal<Order[]>([]);
    selectedStatus = signal<string>('ALL');
    loading = signal<boolean>(false);

    selectedOrder = signal<Order | null>(null);
    detailsDialogVisible = signal<boolean>(false);

    readonly statusOptions = [
        { label: 'Tous les statuts', value: 'ALL' },
        { label: 'En attente', value: 'PENDING' },
        { label: 'Confirmée', value: 'CONFIRMED' },
        { label: 'Annulée', value: 'CANCELLED' }
    ];

    displayedOrders = computed(() => {
        const list = this.orders();
        const status = this.selectedStatus();
        if (status === 'ALL') {
            return list;
        }
        return list.filter((o) => o.status === status);
    });

    ngOnInit(): void {
        this.loadOrders();
        this.listenToQueryParams();
    }

    private listenToQueryParams(): void {
        this.route.queryParams.subscribe((params) => {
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
        this.loading.set(true);
        this.orderService.getAll().subscribe({
            next: (response) => {
                const list = response.data || [];
                this.orders.set(list);
                this.loading.set(false);

                const orderIdStr = this.route.snapshot.queryParamMap.get('orderId');
                if (orderIdStr) {
                    const targetId = Number(orderIdStr);
                    const found = list.find((o) => o.id === targetId);
                    if (found) {
                        this.openDetails(found);
                    }
                }
            },
            error: (err) => {
                this.loading.set(false);
                const errorMsg = err?.error?.message || 'Erreur lors du chargement des commandes';
                this.toastService.error('Erreur', errorMsg);
            }
        });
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
        this.orders.update((list) =>
            list.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        );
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
                this.orderService.confirm(order.id).subscribe({
                    next: (res) => {
                        this.toastService.success('Succès', 'Commande confirmée avec succès');
                        this.onOrderUpdated(res.data);
                    },
                    error: (err) => {
                        const errorMsg = err?.error?.message || 'Erreur lors de la confirmation';
                        this.toastService.error('Erreur', errorMsg);
                    }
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
            header: "Annulation de commande",
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Annuler la commande',
            rejectLabel: 'Retour',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                this.orderService.cancel(order.id).subscribe({
                    next: (res) => {
                        this.toastService.success('Succès', 'Commande annulée avec succès');
                        this.onOrderUpdated(res.data);
                    },
                    error: (err) => {
                        const errorMsg = err?.error?.message || "Erreur lors de l'annulation";
                        this.toastService.error('Erreur', errorMsg);
                    }
                });
            }
        });
    }

    getStatusSeverity(status: OrderStatus): 'warn' | 'success' | 'danger' {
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

    getStatusLabel(status: OrderStatus): string {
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

    getStatusIcon(status: OrderStatus): string {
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

    formatOrderArticles(order: Order): string {
        return formatArticleCount(order.items);
    }

    getTotalArticles(order: Order): number {
        return getTotalArticleCount(order.items);
    }
}
