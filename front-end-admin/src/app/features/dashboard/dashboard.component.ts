import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '@/app/shared/components/status-badge/status-badge.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { MediaUrlPipe } from '@/app/shared/pipes/media-url.pipe';
import { SalesService } from '@/app/features/sales/services/sales.service';
import { Sale, SalesStats, PeriodFilterType } from '@/app/features/sales/models/sale.model';
import { OrderService } from '@/app/features/orders/services/order.service';
import {
    Order,
    OrderItem,
    OrderStatus,
    formatArticleCount,
    formatOrderReference,
    getTotalArticleCount
} from '@/app/features/orders/models/order.model';
import { StockService } from '@/app/features/stock/services/stock.service';
import { StockProduct, LOW_STOCK_THRESHOLD } from '@/app/features/stock/models/stock.model';
import { ProductImageService } from '@/app/features/products/services/product-image.service';
import { AdminContactService } from '@/app/features/contact/services/admin-contact.service';
import { ContactMessage } from '@/app/features/contact/models/contact.model';
import { NotificationService } from '@/app/features/notifications/services/notification.service';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        DecimalPipe,
        DatePipe,
        RouterModule,
        ChartModule,
        TableModule,
        TagModule,
        ButtonModule,
        TooltipModule,
        PageHeaderComponent,
        StatusBadgeComponent,
        MoneyFormatPipe,
        MediaUrlPipe
    ],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
    // Services
    private readonly salesService = inject(SalesService);
    private readonly orderService = inject(OrderService);
    private readonly stockService = inject(StockService);
    private readonly productImageService = inject(ProductImageService);
    private readonly contactService = inject(AdminContactService);
    readonly notificationService = inject(NotificationService);

    // Filter state
    selectedPeriod = signal<PeriodFilterType>('ALL');

    // Loading states
    loadingSales = signal<boolean>(true);
    loadingOrders = signal<boolean>(true);
    loadingStock = signal<boolean>(true);
    loadingMessages = signal<boolean>(true);

    // Business Data signals
    salesStats = signal<SalesStats>({
        revenue: 0,
        salesCount: 0,
        itemsSold: 0,
        averageOrderValue: 0
    });
    salesList = signal<Sale[]>([]);

    // Operational Data signals
    orders = signal<Order[]>([]);
    stockProducts = signal<StockProduct[]>([]);
    contactMessages = signal<ContactMessage[]>([]);
    failedImageIds = signal<Set<number>>(new Set<number>());

    // Constants
    readonly LOW_STOCK_THRESHOLD = LOW_STOCK_THRESHOLD;

    // Period options for the segmented buttons
    readonly periodOptions: { label: string; value: PeriodFilterType }[] = [
        { label: 'Toutes', value: 'ALL' },
        { label: "Aujourd'hui", value: 'TODAY' },
        { label: '7 jours', value: 'LAST_7_DAYS' },
        { label: '30 jours', value: 'LAST_30_DAYS' }
    ];

    // Computed Operational KPI (Representing permanent CURRENT state)
    totalOrdersCount = computed(() => this.orders().length);

    pendingOrdersCount = computed(() =>
        this.orders().filter((o) => o.status === 'PENDING').length
    );

    lowStockCount = computed(() =>
        this.stockProducts().filter(
            (p) => p.stockQuantity > 0 && p.stockQuantity <= LOW_STOCK_THRESHOLD
        ).length
    );

    outOfStockCount = computed(() =>
        this.stockProducts().filter((p) => p.stockQuantity === 0).length
    );

    unreadComplaintsCount = computed(() =>
        this.contactMessages().filter((m) => m.type === 'COMPLAINT' && !m.read).length
    );

    // Computed Recent Collections (Max 5 items)
    recentOrders = computed(() => this.orders().slice(0, 5));

    stockAlerts = computed(() =>
        this.stockProducts()
            .filter((p) => p.stockQuantity <= LOW_STOCK_THRESHOLD)
            .sort((a, b) => a.stockQuantity - b.stockQuantity)
            .slice(0, 5)
    );

    recentNotifications = computed(() =>
        this.notificationService.notifications().slice(0, 5)
    );

    // Chart Data Computation
    chartData = computed(() => {
        const sales = this.salesList();
        const period = this.selectedPeriod();
        return this.buildChartData(sales, period);
    });

    hasSalesData = computed(() => {
        const data = this.chartData();
        return (
            data.labels &&
            data.labels.length > 0 &&
            data.datasets[0].data.some((val: number) => val > 0)
        );
    });

    // Chart display options
    readonly chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                backgroundColor: '#181517',
                titleColor: '#FAF9F7',
                bodyColor: '#C6A15B',
                borderColor: 'rgba(198, 161, 91, 0.25)',
                borderWidth: 1,
                padding: 10,
                displayColors: false,
                callbacks: {
                    label: (context: any) => {
                        const val = Number(context.parsed.y || 0).toLocaleString('fr-FR', {
                            minimumFractionDigits: 3,
                            maximumFractionDigits: 3
                        });
                        return `${val} DT`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: '#8A8588',
                    font: { size: 11, family: 'sans-serif' }
                }
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(255, 255, 255, 0.06)'
                },
                ticks: {
                    color: '#8A8588',
                    font: { size: 11, family: 'sans-serif' },
                    callback: (val: any) => `${val} DT`
                }
            }
        }
    };

    ngOnInit(): void {
        this.loadInitialData();
    }

    /**
     * Charge toutes les données en parallèle au premier chargement.
     */
    private loadInitialData(): void {
        // 1. Ventes (Stats + Graphique) pour la période par défaut ALL
        this.loadSalesData('ALL');

        // 2. Commandes
        this.orderService.getAll().subscribe({
            next: (res) => {
                this.orders.set(res?.data || []);
                this.loadingOrders.set(false);
            },
            error: () => this.loadingOrders.set(false)
        });

        // 3. Stock
        this.stockService.getStockProducts().subscribe({
            next: (res) => {
                this.stockProducts.set(res?.data || []);
                this.loadingStock.set(false);
            },
            error: () => this.loadingStock.set(false)
        });

        // 4. Messages / Réclamations
        this.contactService.getMessages().subscribe({
            next: (res) => {
                this.contactMessages.set(res?.data || []);
                this.loadingMessages.set(false);
            },
            error: () => this.loadingMessages.set(false)
        });
    }

    /**
     * Changement de période :
     * Recharge UNIQUEMENT les ventes (stats et graphique).
     * Les indicateurs opérationnels ne sont PAS rechargés.
     */
    selectPeriod(period: PeriodFilterType): void {
        if (this.selectedPeriod() === period) {
            return;
        }
        this.selectedPeriod.set(period);
        this.loadSalesData(period);
    }

    private loadSalesData(period: PeriodFilterType): void {
        this.loadingSales.set(true);
        const { start, end } = this.calculateDateRange(period);

        // Appel parallèle des stats et de la liste des ventes
        this.salesService.getStats(start, end).subscribe({
            next: (res) => {
                if (res?.data) {
                    this.salesStats.set(res.data);
                }
            },
            error: () => {
                this.salesStats.set({
                    revenue: 0,
                    salesCount: 0,
                    itemsSold: 0,
                    averageOrderValue: 0
                });
            }
        });

        this.salesService.getSales(start, end).subscribe({
            next: (res) => {
                this.salesList.set(res?.data || []);
                this.loadingSales.set(false);
            },
            error: () => {
                this.salesList.set([]);
                this.loadingSales.set(false);
            }
        });
    }

    private calculateDateRange(period: PeriodFilterType): { start?: string; end?: string } {
        const today = new Date();
        if (period === 'TODAY') {
            const todayStr = this.formatDateToIso(today);
            return { start: todayStr, end: todayStr };
        } else if (period === 'LAST_7_DAYS') {
            const past7 = new Date();
            past7.setDate(today.getDate() - 6);
            return {
                start: this.formatDateToIso(past7),
                end: this.formatDateToIso(today)
            };
        } else if (period === 'LAST_30_DAYS') {
            const past30 = new Date();
            past30.setDate(today.getDate() - 29);
            return {
                start: this.formatDateToIso(past30),
                end: this.formatDateToIso(today)
            };
        }
        return { start: undefined, end: undefined };
    }

    /**
     * Construction du jeu de données pour Chart.js selon la période.
     */
    private buildChartData(sales: Sale[], period: PeriodFilterType): { labels: string[]; datasets: any[] } {
        const validSales = sales.filter((s) => !!s.confirmedAt);
        const labels: string[] = [];
        const values: number[] = [];

        if (period === 'TODAY') {
            const todayIso = this.formatDateToIso(new Date());
            const todaySales = validSales.filter((s) => s.confirmedAt?.startsWith(todayIso));
            labels.push("Aujourd'hui");
            const totalRevenue = todaySales.reduce((acc, s) => acc + (s.total || 0), 0);
            values.push(totalRevenue);
        } else if (period === 'LAST_7_DAYS') {
            const today = new Date();
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(today.getDate() - i);
                const iso = this.formatDateToIso(d);
                const dayLabel = d.toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short'
                });
                labels.push(dayLabel);
                const dayTotal = validSales
                    .filter((s) => s.confirmedAt?.startsWith(iso))
                    .reduce((acc, s) => acc + (s.total || 0), 0);
                values.push(dayTotal);
            }
        } else if (period === 'LAST_30_DAYS') {
            const today = new Date();
            for (let i = 29; i >= 0; i--) {
                const d = new Date();
                d.setDate(today.getDate() - i);
                const iso = this.formatDateToIso(d);
                const dayLabel = d.toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short'
                });
                labels.push(dayLabel);
                const dayTotal = validSales
                    .filter((s) => s.confirmedAt?.startsWith(iso))
                    .reduce((acc, s) => acc + (s.total || 0), 0);
                values.push(dayTotal);
            }
        } else {
            // ALL : Agrégation intelligente par jour si période courte, ou par mois si historique étendu
            if (validSales.length === 0) {
                return { labels: [], datasets: [] };
            }

            // Tri chronologique des ventes confirmées
            const sorted = [...validSales].sort(
                (a, b) => new Date(a.confirmedAt!).getTime() - new Date(b.confirmedAt!).getTime()
            );

            const firstDate = new Date(sorted[0].confirmedAt!);
            const lastDate = new Date(sorted[sorted.length - 1].confirmedAt!);
            const diffDays = Math.ceil(
                (lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            if (diffDays <= 31) {
                // Agrégation par jour
                const dayMap = new Map<string, number>();
                for (const sale of sorted) {
                    const dayKey = sale.confirmedAt!.substring(0, 10);
                    dayMap.set(dayKey, (dayMap.get(dayKey) || 0) + (sale.total || 0));
                }
                for (const [key, val] of dayMap.entries()) {
                    const parts = key.split('-');
                    labels.push(`${parts[2]}/${parts[1]}`);
                    values.push(val);
                }
            } else {
                // Agrégation par mois (ex: "Janv 2026")
                const monthMap = new Map<string, number>();
                for (const sale of sorted) {
                    const monthKey = sale.confirmedAt!.substring(0, 7);
                    monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + (sale.total || 0));
                }
                for (const [key, val] of monthMap.entries()) {
                    const [year, month] = key.split('-');
                    const date = new Date(Number(year), Number(month) - 1, 1);
                    labels.push(
                        date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })
                    );
                    values.push(val);
                }
            }
        }

        return {
            labels,
            datasets: [
                {
                    label: "Chiffre d'affaires (DT)",
                    data: values,
                    fill: true,
                    borderColor: '#C6A15B',
                    backgroundColor: 'rgba(198, 161, 91, 0.08)',
                    tension: 0.35,
                    borderWidth: 2,
                    pointBackgroundColor: '#C6A15B',
                    pointBorderColor: '#ffffff',
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        };
    }

    // UI Helpers
    formatOrderRef(order: Order): string {
        return formatOrderReference(order);
    }

    formatArticles(items?: OrderItem[] | null): string {
        return formatArticleCount(items);
    }

    getOrderStatusLabel(status: OrderStatus): string {
        switch (status) {
            case 'PENDING':
                return 'En attente';
            case 'CONFIRMED':
                return 'Confirmée';
            case 'CANCELLED':
                return 'Annulée';
            default:
                return status;
        }
    }

    getOrderStatusSeverity(status: OrderStatus): 'warn' | 'success' | 'danger' {
        switch (status) {
            case 'PENDING':
                return 'warn';
            case 'CONFIRMED':
                return 'success';
            case 'CANCELLED':
                return 'danger';
            default:
                return 'warn';
        }
    }

    getImageUrl(path: string | null | undefined): string {
        return this.productImageService.getImageUrl(path || '');
    }

    hasValidImage(product: StockProduct): boolean {
        return !!product.mainImageUrl && !this.failedImageIds().has(product.id);
    }

    onImageError(productId: number): void {
        this.failedImageIds.update((set) => {
            const next = new Set(set);
            next.add(productId);
            return next;
        });
    }

    private formatDateToIso(d: Date): string {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}
