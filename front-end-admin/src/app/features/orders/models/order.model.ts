export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface OrderItem {
    id: number;
    productId: number;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface Order {
    id: number;
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    deliveryAddress: string;
    notes?: string | null;
    status: OrderStatus;
    totalAmount: number;
    createdAt: string;
    updatedAt: string;
    items: OrderItem[];
}
