export type StockMovementType = 'INITIAL' | 'IN' | 'OUT' | 'ADJUSTMENT';

export interface StockProduct {
    id: number;
    name: string;
    slug: string;
    price: number;
    stockQuantity: number;
    active: boolean;
    categoryId?: number | null;
    categoryName?: string | null;
    mainImageUrl?: string | null;
}

export interface StockMovement {
    id: number;
    productId: number;
    productName: string;
    type: StockMovementType;
    quantityChange: number;
    stockBefore: number;
    stockAfter: number;
    orderId?: number | null;
    orderReference?: string | null;
    reason?: string | null;
    createdAt: string;
}

export interface RestockRequest {
    quantity: number;
    reason?: string;
}

export interface StockAdjustmentRequest {
    newStock: number;
    reason: string;
}

export const LOW_STOCK_THRESHOLD = 3;

export type StockStatus = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface StockStatusOption {
    label: string;
    value: StockStatus;
}
