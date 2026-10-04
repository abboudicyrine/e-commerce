import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { ToastService } from '@/app/core/ui/toast.service';
import { NotificationService } from '../../services/notification.service';
import { Notification } from '../../models/notification.model';

@Component({
    selector: 'app-notification-list',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        PageHeaderComponent
    ],
    templateUrl: './notification-list.component.html',
    styleUrl: './notification-list.component.scss'
})
export class NotificationListComponent implements OnInit {
    private readonly notificationService = inject(NotificationService);
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);

    readonly notifications = this.notificationService.notifications;
    readonly loading = this.notificationService.loading;
    readonly selectedFilter = signal<'ALL' | 'UNREAD'>('ALL');

    readonly totalCount = computed(() => this.notifications().length);
    readonly unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

    readonly displayedNotifications = computed(() => {
        const list = this.notifications();
        if (this.selectedFilter() === 'UNREAD') {
            return list.filter((n) => !n.read);
        }
        return list;
    });

    ngOnInit(): void {
        if (this.notifications().length === 0) {
            this.loadNotifications();
        } else {
            this.notificationService.fetchNotificationsSilently().subscribe();
        }
    }

    loadNotifications(): void {
        this.notificationService.loadNotifications().subscribe({
            error: (err) => {
                const errorMsg = err?.error?.message || 'Erreur lors du chargement des notifications';
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    setFilter(filter: 'ALL' | 'UNREAD'): void {
        this.selectedFilter.set(filter);
    }

    markAllAsRead(): void {
        if (this.unreadCount() === 0) return;

        this.notificationService.markAllAsRead().subscribe({
            next: () => {
                this.toastService.success('Succès', 'Toutes les notifications ont été marquées comme lues');
            },
            error: (err) => {
                const errorMsg = err?.error?.message || 'Erreur lors de la mise à jour';
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }

    onNotificationClick(notification: Notification): void {
        if (!notification.read) {
            this.notificationService.markAsRead(notification.id).subscribe();
        }

        if (notification.orderId) {
            this.router.navigate(['/orders'], {
                queryParams: { orderId: notification.orderId }
            });
        }
    }

    markAsRead(notification: Notification, event: Event): void {
        event.stopPropagation();
        if (notification.read) return;

        this.notificationService.markAsRead(notification.id).subscribe({
            next: () => {
                this.toastService.success('Succès', 'Notification marquée comme lue');
            },
            error: (err) => {
                const errorMsg = err?.error?.message || 'Erreur lors de la mise à jour';
                this.toastService.error('Erreur', errorMsg);
            }
        });
    }
}
