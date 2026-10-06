import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpContext } from '@angular/common/http';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { SKIP_LOADER, NO_TOAST } from '@/app/core/http/context-tokens';
import { Notification } from '../models/notification.model';

/**
 * Pure HTTP/API Service for administrative notifications.
 * Focuses strictly on backend communication; reactive state and polling belong to NotificationsStore.
 */
@Injectable({
    providedIn: 'root'
})
export class NotificationService extends BaseApiService {
    private readonly endpoint = '/admin/notifications';

    /**
     * Standard notification retrieval (triggers loader if not suppressed).
     */
    getNotifications(): Observable<ApiResponse<Notification[]>> {
        return this.get<ApiResponse<Notification[]>>(this.endpoint);
    }

    /**
     * Silent notification polling retrieval (suppresses global loader and error toasts).
     */
    fetchNotificationsSilently(): Observable<ApiResponse<Notification[]>> {
        const context = new HttpContext().set(SKIP_LOADER, true).set(NO_TOAST, true);
        return this.get<ApiResponse<Notification[]>>(this.endpoint, undefined, { context });
    }

    /**
     * Retrieves the count of unread notifications from backend.
     */
    getUnreadCount(): Observable<ApiResponse<number>> {
        return this.get<ApiResponse<number>>(`${this.endpoint}/unread-count`);
    }

    /**
     * Marks a single notification as read.
     */
    markAsRead(id: number): Observable<ApiResponse<Notification>> {
        return this.put<ApiResponse<Notification>>(`${this.endpoint}/${id}/read`);
    }

    /**
     * Marks all notifications as read.
     */
    markAllAsRead(): Observable<ApiResponse<void>> {
        return this.put<ApiResponse<void>>(`${this.endpoint}/read-all`);
    }

    // Backwards compatibility alias
    loadNotifications(): Observable<ApiResponse<Notification[]>> {
        return this.getNotifications();
    }
}
