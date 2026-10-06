import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { ToastService } from '@/app/core/ui/toast.service';
import { SalesService } from '../../services/sales.service';
import { Sale, SalesStats, PeriodFilterType } from '../../models/sale.model';
import { OrderDetailsComponent } from '@/app/features/orders/components/order-details/order-details.component';
import { OrderService } from '@/app/features/orders/services/order.service';
import { Order } from '@/app/features/orders/models/order.model';

@Component({
    selector: 'app-sales-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        PageHeaderComponent,
        OrderDetailsComponent,
        MoneyFormatPipe
    ],
    templateUrl: './sales-list.component.html',
    styleUrl: './sales-list.component.scss'
})
export class SalesListComponent implements OnInit {
    private readonly salesService = inject(SalesService);
    private readonly orderService = inject(OrderService);
    private readonly toastService = inject(ToastService);

    sales = signal<Sale[]>([]);
    stats = signal<SalesStats>({
        revenue: 0,
        salesCount: 0,
        itemsSold: 0,
        averageOrderValue: 0
    });
    loading = signal<boolean>(false);

    // Period filter state
    selectedPeriod = signal<PeriodFilterType>('ALL');
    startDate = signal<string>('');
    endDate = signal<string>('');

    // Custom period inputs
    customStartDate = signal<string>('');
    customEndDate = signal<string>('');

    // Order details dialog state
    selectedOrder = signal<Order | null>(null);
    detailsDialogVisible = signal<boolean>(false);

    ngOnInit(): void {
        this.selectPeriod('ALL');
    }

    selectPeriod(period: PeriodFilterType): void {
        this.selectedPeriod.set(period);
        const today = new Date();

        if (period === 'ALL') {
            this.startDate.set('');
            this.endDate.set('');
            this.loadData();
        } else if (period === 'TODAY') {
            const todayStr = this.formatDateToIso(today);
            this.startDate.set(todayStr);
            this.endDate.set(todayStr);
            this.loadData();
        } else if (period === 'LAST_7_DAYS') {
            const past7 = new Date();
            past7.setDate(today.getDate() - 6);
            this.startDate.set(this.formatDateToIso(past7));
            this.endDate.set(this.formatDateToIso(today));
            this.loadData();
        } else if (period === 'LAST_30_DAYS') {
            const past30 = new Date();
            past30.setDate(today.getDate() - 29);
            this.startDate.set(this.formatDateToIso(past30));
            this.endDate.set(this.formatDateToIso(today));
            this.loadData();
        } else if (period === 'CUSTOM') {
            if (!this.customStartDate()) {
                const past30 = new Date();
                past30.setDate(today.getDate() - 29);
                this.customStartDate.set(this.formatDateToIso(past30));
            }
            if (!this.customEndDate()) {
                this.customEndDate.set(this.formatDateToIso(today));
            }
            // Do not reload immediately on custom; wait for "Appliquer"
        }
    }

    applyCustomPeriod(): void {
        const start = this.customStartDate();
        const end = this.customEndDate();

        if (!start || !end) {
            this.toastService.error('Erreur', 'Veuillez sélectionner une date de début et de fin');
            return;
        }

        if (start > end) {
            this.toastService.error('Erreur', 'La date de début ne peut pas être postérieure à la date de fin');
            return;
        }

        this.startDate.set(start);
        this.endDate.set(end);
        this.loadData();
    }

    loadData(): void {
        this.loading.set(true);
        const start = this.startDate();
        const end = this.endDate();

        // Load stats and sales list concurrently from backend
        this.salesService.getStats(start, end).subscribe({
            next: (res) => {
                if (res.data) {
                    this.stats.set(res.data);
                }
            },
            error: () => {
                // Erreur gérée par l'intercepteur global errorInterceptor
            }
        });

        this.salesService.getSales(start, end).subscribe({
            next: (res) => {
                this.sales.set(res.data || []);
                this.loading.set(false);
            },
            error: () => {
                this.loading.set(false);
                // Erreur gérée par l'intercepteur global errorInterceptor
            }
        });
    }

    viewOrderDetails(sale: Sale): void {
        this.loading.set(true);
        this.orderService.getById(sale.id).subscribe({
            next: (res) => {
                this.loading.set(false);
                if (res.data) {
                    this.selectedOrder.set(res.data);
                    this.detailsDialogVisible.set(true);
                }
            },
            error: () => {
                this.loading.set(false);
                // Erreur gérée par l'intercepteur global errorInterceptor
            }
        });
    }

    getSaleDate(sale: Sale): string | undefined {
        return sale.confirmedAt || undefined;
    }

    private formatDateToIso(d: Date): string {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}
