import { Component, ElementRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AuthService } from '@/app/features/auth/services/auth.service';
import { NotificationService } from '@/app/features/notifications/services/notification.service';
import { Notification } from '@/app/features/notifications/models/notification.model';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './app-topbar.component.html',
    styleUrl: './app-topbar.component.scss'
})
export class AppTopbarComponent implements OnInit {
    readonly layoutService = inject(LayoutService);
    readonly authService = inject(AuthService);
    readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly elementRef = inject(ElementRef);

    readonly panelOpen = signal<boolean>(false);
    readonly unreadCount = this.notificationService.unreadCount;
    readonly recentNotifications = computed(() => this.notificationService.notifications().slice(0, 5));

    readonly adminDisplayName = computed(() => {
        const email = this.authService.currentUser()?.email;
        if (!email) return 'Admin';
        const namePart = email.split('@')[0];
        return namePart.charAt(0).toUpperCase() + namePart.slice(1);
    });

    readonly adminInitial = computed(() => this.adminDisplayName().charAt(0));

    ngOnInit(): void {
        this.notificationService.loadUnreadCount().subscribe();
        this.notificationService.loadNotifications().subscribe();
    }

    toggleNotificationsPanel(event: Event): void {
        event.stopPropagation();
        const nextState = !this.panelOpen();
        this.panelOpen.set(nextState);
        if (nextState) {
            this.notificationService.loadNotifications().subscribe();
        }
    }

    markAllAsRead(event: Event): void {
        event.stopPropagation();
        if (this.unreadCount() === 0) return;
        this.notificationService.markAllAsRead().subscribe();
    }

    onNotificationClick(notification: Notification, event: Event): void {
        event.stopPropagation();
        if (!notification.read) {
            this.notificationService.markAsRead(notification.id).subscribe();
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
        this.authService.logout();
    }
}
