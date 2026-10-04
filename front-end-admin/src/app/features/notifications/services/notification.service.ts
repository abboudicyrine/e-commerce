import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Observable, Subscription, catchError, of, switchMap, tap, timer } from 'rxjs';
import { BaseApiService } from '@/app/core/services/base-api.service';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { AuthService } from '@/app/features/auth/services/auth.service';
import { Notification } from '../models/notification.model';

@Injectable({
    providedIn: 'root'
})
export class NotificationService extends BaseApiService {
    private readonly endpoint = '/admin/notifications';
    private readonly authService = inject(AuthService);
    private readonly destroyRef = inject(DestroyRef);

    private pollingSubscription: Subscription | null = null;
    private readonly POLLING_INTERVAL_MS = 15000; // Polling léger toutes les 15 secondes

    readonly notifications = signal<Notification[]>([]);
    readonly unreadCount = signal<number>(0);
    readonly loading = signal<boolean>(false);

    constructor() {
        super();

        // Réaction automatique à l'état de connexion de l'administrateur
        effect(() => {
            const authenticated = this.authService.isAuthenticated();
            untracked(() => {
                if (authenticated) {
                    this.startPolling();
                } else {
                    this.stopPolling();
                }
            });
        });

        // Nettoyage en cas de destruction du service
        this.destroyRef.onDestroy(() => {
            this.stopPolling();
        });
    }

    /**
     * Démarre le polling centralisé toutes les 15 secondes.
     * Idempotent : ne recrée pas de timer s'il est déjà en cours.
     */
    startPolling(): void {
        if (!this.authService.isAuthenticated()) {
            return;
        }

        if (this.pollingSubscription && !this.pollingSubscription.closed) {
            return;
        }

        // timer(0, 15000) déclenche un premier appel silencieux immédiat (t=0) puis toutes les 15s
        this.pollingSubscription = timer(0, this.POLLING_INTERVAL_MS)
            .pipe(
                switchMap(() => {
                    const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
                    if (!token || !this.authService.isAuthenticated()) {
                        this.stopPolling();
                        return of(null);
                    }
                    return this.fetchNotificationsSilently();
                })
            )
            .subscribe();
    }

    /**
     * Arrête définitivement le polling et réinitialise les états en cas de déconnexion.
     */
    stopPolling(): void {
        if (this.pollingSubscription) {
            this.pollingSubscription.unsubscribe();
            this.pollingSubscription = null;
        }
        this.notifications.set([]);
        this.unreadCount.set(0);
    }

    /**
     * Récupère silencieusement les notifications en arrière-plan sans activer le loader
     * global ni afficher de toasts d'erreur en cas de coupure temporaire du réseau.
     */
    fetchNotificationsSilently(): Observable<ApiResponse<Notification[]> | null> {
        const headers = {
            'skip-loader': 'true',
            'skip-error-toast': 'true'
        };

        return this.get<ApiResponse<Notification[]>>(this.endpoint, undefined, headers).pipe(
            tap({
                next: (res) => {
                    if (res?.success && Array.isArray(res.data)) {
                        this.applyIncomingNotifications(res.data);
                    }
                }
            }),
            catchError(() => of(null)) // Tolérant aux pannes temporaires sans interrompre le timer
        );
    }

    private applyIncomingNotifications(incoming: Notification[]): void {
        const current = this.notifications();
        if (this.hasNotificationsChanged(current, incoming)) {
            this.notifications.set(incoming);
            const unread = incoming.filter((n) => !n.read).length;
            this.unreadCount.set(unread);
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
