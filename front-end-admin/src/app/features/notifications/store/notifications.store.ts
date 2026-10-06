import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, Subscription, catchError, finalize, of, switchMap, tap, timer } from 'rxjs';
import { NotificationService } from '../services/notification.service';
import { Notification } from '../models/notification.model';
import { AuthStore } from '@/app/core/auth/auth.store';

/**
 * Signal-based Store managing notification state and centralized background polling.
 * Follows the ONAS Angular 21 Signal Store pattern.
 *
 * CRITICAL INVARIANT:
 * NotificationsStore is the SINGLE AUTHORITATIVE OWNER of the 15-second polling loop.
 * It automatically activates upon user authentication and terminates on logout.
 */
@Injectable({
    providedIn: 'root'
})
export class NotificationsStore {
    private readonly notificationService = inject(NotificationService);
    private readonly authStore = inject(AuthStore);
    private readonly destroyRef = inject(DestroyRef);

    private pollingSubscription: Subscription | null = null;
    private readonly POLLING_INTERVAL_MS = 15000; // 15s interval

    // Private writable state
    private readonly _notifications = signal<Notification[]>([]);
    private readonly _loading = signal<boolean>(false);
    private readonly _error = signal<string | null>(null);

    // Public readonly state selectors
    readonly notifications = this._notifications.asReadonly();
    readonly loading = this._loading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived reactive state (computed)
    readonly unreadCount = computed<number>(() =>
        this._notifications().filter((n) => !n.read).length
    );
    readonly hasUnread = computed<boolean>(() => this.unreadCount() > 0);
    readonly recentNotifications = computed<Notification[]>(() =>
        this._notifications().slice(0, 5)
    );

    constructor() {
        // Automatically start/stop polling based on authentication state
        effect(() => {
            const authenticated = this.authStore.isAuthenticated();
            untracked(() => {
                if (authenticated) {
                    this.startPolling();
                } else {
                    this.stopPolling();
                }
            });
        });

        // Cleanup on service destruction
        this.destroyRef.onDestroy(() => {
            this.stopPolling();
        });
    }

    /**
     * Starts the single authoritative background polling timer.
     * Idempotent: does nothing if already polling or unauthenticated.
     */
    startPolling(): void {
        if (!this.authStore.isAuthenticated()) {
            return;
        }

        if (this.pollingSubscription && !this.pollingSubscription.closed) {
            return;
        }

        this.pollingSubscription = timer(0, this.POLLING_INTERVAL_MS)
            .pipe(
                switchMap(() => {
                    if (!this.authStore.isAuthenticated()) {
                        this.stopPolling();
                        return of(null);
                    }
                    return this.notificationService.fetchNotificationsSilently().pipe(
                        tap({
                            next: (res) => {
                                if (res?.success && Array.isArray(res.data)) {
                                    this.applyIncomingNotifications(res.data);
                                }
                            }
                        }),
                        catchError(() => of(null))
                    );
                })
            )
            .subscribe();
    }

    /**
     * Stops the background polling loop and cleans up state.
     */
    stopPolling(): void {
        if (this.pollingSubscription) {
            this.pollingSubscription.unsubscribe();
            this.pollingSubscription = null;
        }
        this._notifications.set([]);
    }

    /**
     * Silently refreshes notifications without displaying a visual loading indicator.
     */
    refreshSilently(): void {
        if (!this.authStore.isAuthenticated()) {
            return;
        }
        this.notificationService.fetchNotificationsSilently().subscribe({
            next: (res) => {
                if (res?.success && Array.isArray(res.data)) {
                    this.applyIncomingNotifications(res.data);
                }
            }
        });
    }

    /**
     * Explicitly loads notifications with visual loading spinner.
     */
    loadNotifications(onError?: (err: any) => void): void {
        this._loading.set(true);
        this._error.set(null);

        this.notificationService.getNotifications()
            .pipe(finalize(() => this._loading.set(false)))
            .subscribe({
                next: (res) => {
                    if (res?.data) {
                        this._notifications.set(res.data);
                    }
                },
                error: (err) => {
                    const msg = err?.error?.message || 'Erreur lors du chargement des notifications';
                    this._error.set(msg);
                    onError?.(err);
                }
            });
    }

    /**
     * Marks a specific notification as read and updates store state.
     */
    markAsRead(id: number, onSuccess?: () => void, onError?: (err: any) => void): void {
        this.notificationService.markAsRead(id).subscribe({
            next: () => {
                this._notifications.update((list) =>
                    list.map((item) => (item.id === id ? { ...item, read: true } : item))
                );
                onSuccess?.();
            },
            error: (err) => {
                onError?.(err);
            }
        });
    }

    /**
     * Marks all notifications as read and updates store state.
     */
    markAllAsRead(onSuccess?: () => void, onError?: (err: any) => void): void {
        this.notificationService.markAllAsRead().subscribe({
            next: () => {
                this._notifications.update((list) =>
                    list.map((item) => ({ ...item, read: true }))
                );
                onSuccess?.();
            },
            error: (err) => {
                onError?.(err);
            }
        });
    }

    private applyIncomingNotifications(incoming: Notification[]): void {
        const current = this._notifications();
        if (this.hasNotificationsChanged(current, incoming)) {
            this._notifications.set(incoming);
        }
    }

    private hasNotificationsChanged(current: Notification[], incoming: Notification[]): boolean {
        if (current.length !== incoming.length) return true;
        for (let i = 0; i < current.length; i++) {
            const c = current[i];
            const n = incoming[i];
            if (c.id !== n.id || c.read !== n.read || c.title !== n.title || c.message !== n.message) {
                return true;
            }
        }
        return false;
    }
}
