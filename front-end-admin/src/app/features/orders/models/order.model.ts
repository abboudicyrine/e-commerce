export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';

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
    confirmedAt?: string | null;
    deliveredAt?: string | null;
    items: OrderItem[];
}

/**
 * Calcule le nombre total d'unités d'articles d'une commande (somme des quantités de chaque ligne).
 */
export function getTotalArticleCount(items?: OrderItem[] | null): number {
    if (!items || items.length === 0) {
        return 0;
    }
    return items.reduce((sum, item) => sum + (item.quantity || 0), 0);
}

/**
 * Formate le libellé du nombre d'articles avec gestion du singulier/pluriel :
 * "1 article", "2 articles"...
 */
export function formatArticleCount(items?: OrderItem[] | null): string {
    const total = getTotalArticleCount(items);
    return `${total} ${total > 1 ? 'articles' : 'article'}`;
}

/**
 * Formate la référence officielle de commande Maison M : CMD-YYYY-XXXX
 */
export function formatOrderReference(order?: Order | null): string {
    if (!order || !order.id) {
        return '';
    }
    const year = order.createdAt ? new Date(order.createdAt).getFullYear() : new Date().getFullYear();
    return `CMD-${year}-${order.id.toString().padStart(4, '0')}`;
}
