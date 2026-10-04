import { OrderStatus } from '../../orders/models/order.model';

export interface Sale {
    id: number;
    reference: string;
    customerName: string;
    customerPhone: string;
    confirmedAt: string | null;
    createdAt: string;
    totalQuantity: number;
    total: number;
    status: OrderStatus;
}

export interface SalesStats {
    revenue: number;
    salesCount: number;
    itemsSold: number;
    averageOrderValue: number;
}

export type PeriodFilterType = 'ALL' | 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'CUSTOM';
