import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AuthStore } from '@/app/core/auth/auth.store';
import { NotificationsStore } from '@/app/features/notifications/store/notifications.store';
import { Notification } from '@/app/features/notifications/models/notification.model';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './app-topbar.component.html',
    styleUrl: './app-topbar.component.scss'
})
export class AppTopbarComponent {
    readonly layoutService = inject(LayoutService);
    readonly authStore = inject(AuthStore);
    readonly notificationsStore = inject(NotificationsStore);
    private readonly router = inject(Router);
    private readonly elementRef = inject(ElementRef);

    readonly panelOpen = signal<boolean>(false);
    readonly unreadCount = this.notificationsStore.unreadCount;
    readonly recentNotifications = this.notificationsStore.recentNotifications;

    readonly currentUser = this.authStore.currentUser;
    readonly adminEmail = computed(() => this.currentUser()?.email ?? '');
    readonly adminInitial = computed(() => {
        const email = this.adminEmail();
        return email ? email.charAt(0).toUpperCase() : '';
    });

    toggleNotificationsPanel(event: Event): void {
        event.stopPropagation();
        const nextState = !this.panelOpen();
        this.panelOpen.set(nextState);
        if (nextState) {
            this.notificationsStore.refreshSilently();
        }
    }

    markAllAsRead(event: Event): void {
        event.stopPropagation();
        if (this.unreadCount() === 0) return;
        this.notificationsStore.markAllAsRead();
    }

    onNotificationClick(notification: Notification, event: Event): void {
        event.stopPropagation();
        if (!notification.read) {
            this.notificationsStore.markAsRead(notification.id);
        }
        this.panelOpen.set(false);
        if (notification.orderId) {
            this.router.navigate(['/orders'], {
                queryParams: { orderId: notification.orderId }
            });
        }
    }

    goToAllNotifications(event?: Event): void {
        if (event) event.stopPropagation();
        this.panelOpen.set(false);
        this.router.navigate(['/notifications']);
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        if (!this.panelOpen()) return;
        const target = event.target as HTMLElement;
        if (!this.elementRef.nativeElement.contains(target)) {
            this.panelOpen.set(false);
        }
    }

    toggleDarkMode(): void {
        this.layoutService.layoutConfig.update((state) => ({
            ...state,
            darkTheme: !state.darkTheme
        }));
    }

    logout(): void {
        this.notificationsStore.stopPolling();
        this.authStore.logout();
    }
}
