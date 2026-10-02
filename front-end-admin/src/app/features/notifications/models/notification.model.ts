export type NotificationType = 'NEW_ORDER';

export interface Notification {
    id: number;
    type: NotificationType;
    title: string;
    message: string;
    read: boolean;
    orderId?: number | null;
    orderReference?: string | null;
    createdAt: string;
}

export type AdminNotification = Notification;
