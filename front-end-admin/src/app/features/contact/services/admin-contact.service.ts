import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { ContactMessage } from '../models/contact.model';

@Injectable({
    providedIn: 'root'
})
export class AdminContactService extends BaseApiService {
    private readonly endpoint = '/admin/contact-messages';

    readonly messages = signal<ContactMessage[]>([]);
    readonly unreadCount = signal<number>(0);
    readonly loading = signal<boolean>(false);

    getMessages(): Observable<ApiResponse<ContactMessage[]>> {
        this.loading.set(true);
        return this.get<ApiResponse<ContactMessage[]>>(this.endpoint).pipe(
            tap({
                next: (res) => {
                    const list = res?.data || [];
                    this.messages.set(list);
                    const unread = list.filter((m) => !m.read).length;
                    this.unreadCount.set(unread);
                    this.loading.set(false);
                },
                error: () => {
                    this.loading.set(false);
                }
            })
        );
    }

    getMessage(id: number): Observable<ApiResponse<ContactMessage>> {
        return this.get<ApiResponse<ContactMessage>>(`${this.endpoint}/${id}`);
    }

    markAsRead(id: number): Observable<ApiResponse<ContactMessage>> {
        return this.put<ApiResponse<ContactMessage>>(`${this.endpoint}/${id}/read`).pipe(
            tap({
                next: (res) => {
                    this.messages.update((list) =>
                        list.map((item) => (item.id === id ? { ...item, read: true } : item))
                    );
                    this.unreadCount.update((count) => Math.max(0, count - 1));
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

    loadMessages(): Observable<ApiResponse<ContactMessage[]>> {
        return this.getMessages();
    }

    loadUnreadCount(): Observable<ApiResponse<number>> {
        return this.getUnreadCount();
    }
}
