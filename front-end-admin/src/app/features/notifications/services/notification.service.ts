import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { Notification } from '../models/notification.model';

@Injectable({
    providedIn: 'root'
})
export class NotificationService extends BaseApiService {
    private readonly endpoint = '/admin/notifications';

    readonly notifications = signal<Notification[]>([]);
    readonly unreadCount = signal<number>(0);
    readonly loading = signal<boolean>(false);

    getNotifications(): Observable<ApiResponse<Notification[]>> {
        this.loading.set(true);
        return this.get<ApiResponse<Notification[]>>(this.endpoint).pipe(
            tap({
                next: (res) => {
                    const list = res.data || [];
                    this.notifications.set(list);
                    const unread = list.filter((n) => !n.read).length;
                    this.unreadCount.set(unread);
                    this.loading.set(false);
                },
                error: () => {
                    this.loading.set(false);
                }
            })
        );
    }

    getUnreadCount(): Observable<ApiResponse<number>> {
        return this.get<ApiResponse<number>>(`${this.endpoint}/unread-count`).pipe(
            tap({
                next: (res) => {
                    if (res && typeof res.data === 'number') {
                        this.unreadCount.set(res.data);
                    }
                }
            })
        );
    }

    markAsRead(id: number): Observable<ApiResponse<Notification>> {
        return this.put<ApiResponse<Notification>>(`${this.endpoint}/${id}/read`).pipe(
            tap({
                next: (res) => {
                    const updated = res.data;
                    this.notifications.update((list) =>
                        list.map((item) => (item.id === id ? { ...item, read: true } : item))
                    );
                    this.unreadCount.update((count) => Math.max(0, count - 1));
                }
            })
        );
    }

    markAllAsRead(): Observable<ApiResponse<void>> {
        return this.put<ApiResponse<void>>(`${this.endpoint}/read-all`).pipe(
            tap({
                next: () => {
                    this.notifications.update((list) =>
                        list.map((item) => ({ ...item, read: true }))
                    );
                    this.unreadCount.set(0);
                }
            })
        );
    }

    loadNotifications(): Observable<ApiResponse<Notification[]>> {
        return this.getNotifications();
    }

    loadUnreadCount(): Observable<ApiResponse<number>> {
        return this.getUnreadCount();
    }
}
