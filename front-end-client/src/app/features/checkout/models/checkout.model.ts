export interface OrderItemRequest {
    productId: number;
    quantity: number;
}

export interface CreateOrderRequest {
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    deliveryAddress: string;
    notes?: string | null;
    items: OrderItemRequest[];
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemDto {
    id: number;
    productId: number;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface OrderDto {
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
    items: OrderItemDto[];
}
