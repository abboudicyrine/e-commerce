export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemTracking {
    id: number;
    productId: number;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface OrderTracking {
    id: number;
    reference: string;
    status: OrderStatus;
    totalAmount: number;
    createdAt: string;
    confirmedAt?: string | null;
    deliveredAt?: string | null;
    items: OrderItemTracking[];
}

export interface OrderStatusConfig {
    label: string;
    badgeClass: string;
    icon: string;
    description: string;
}

export const ORDER_STATUS_MAP: Record<OrderStatus, OrderStatusConfig> = {
    PENDING: {
        label: 'Commande reçue',
        badgeClass: 'bg-[var(--app-primary-soft)] text-[var(--app-primary)] border border-[var(--app-primary)]/20',
        icon: 'pi pi-clock',
        description: 'Votre commande a été enregistrée avec succès. Notre équipe vous contactera par téléphone pour confirmer la livraison.'
    },
    CONFIRMED: {
        label: 'Commande confirmée',
        badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        icon: 'pi pi-check-circle',
        description: 'Votre commande a été confirmée par notre équipe et est en cours de préparation dans nos ateliers.'
    },
    DELIVERED: {
        label: 'Commande livrée',
        badgeClass: 'bg-blue-50 text-blue-700 border border-blue-200',
        icon: 'pi pi-truck',
        description: 'Votre commande a été livrée au client avec succès. Nous vous remercions pour votre confiance.'
    },
    CANCELLED: {
        label: 'Commande annulée',
        badgeClass: 'bg-red-50 text-red-700 border border-red-200',
        icon: 'pi pi-times-circle',
        description: 'Cette commande a été annulée.'
    }
};
