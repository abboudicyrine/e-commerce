import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderTrackingStore } from './store/order-tracking.store';
import { OrderStatus, OrderStatusConfig, OrderTracking, ORDER_STATUS_MAP } from './models/order-tracking.model';
import { MoneyFormatPipe, formatMoney } from '@/app/shared/pipes/money-format.pipe';

@Component({
    selector: 'app-order-tracking',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink, MoneyFormatPipe],
    templateUrl: './order-tracking.component.html',
    styleUrl: './order-tracking.component.scss'
})
export class OrderTrackingComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    readonly store = inject(OrderTrackingStore);

    // Readonly signals delegated from OrderTrackingStore
    readonly isSearching = this.store.loading;
    readonly hasSearched = this.store.hasSearched;
    readonly searchedPhone = this.store.searchedPhone;
    readonly orders = this.store.orders;
    readonly expandedOrderIds = this.store.expandedOrderIds;
    readonly error = this.store.error;

    readonly trackingForm: FormGroup = this.fb.group({
        phone: ['', [Validators.required, Validators.pattern(/^[0-9\s+]{8,15}$/)]]
    });

    ngOnInit(): void {
        const queryPhone = this.route.snapshot.queryParamMap.get('phone');
        if (queryPhone) {
            this.trackingForm.patchValue({ phone: queryPhone });
            this.search();
        }
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.trackingForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    search(): void {
        if (this.trackingForm.invalid) {
            this.trackingForm.markAllAsTouched();
            return;
        }

        const rawPhone = this.trackingForm.get('phone')?.value || '';
        const cleanPhone = rawPhone.trim().replace(/\s+/g, '');

        if (!cleanPhone) {
            this.trackingForm.markAllAsTouched();
            return;
        }

        this.store.searchByPhone(cleanPhone);
    }

    toggleOrderDetails(orderId: number): void {
        this.store.toggleOrderDetails(orderId);
    }

    isOrderExpanded(orderId: number): boolean {
        return this.store.isOrderExpanded(orderId);
    }

    getStatusConfig(status: OrderStatus): OrderStatusConfig {
        return ORDER_STATUS_MAP[status] || {
            label: status,
            badgeClass: 'bg-gray-100 text-gray-800 border-gray-200',
            icon: 'pi pi-info-circle',
            description: ''
        };
    }

    getTotalArticlesCount(order: OrderTracking): number {
        if (!order.items) return 0;
        return order.items.reduce((acc, item) => acc + (item.quantity || 0), 0);
    }

    formatPrice(price: number | undefined | null): string {
        return formatMoney(price);
    }

    formatDate(dateString: string | undefined | null): string {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return new Intl.DateTimeFormat('fr-TN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }).format(date);
        } catch {
            return dateString;
        }
    }

    formatDateTime(dateString: string | undefined | null): string {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return new Intl.DateTimeFormat('fr-TN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }).format(date);
        } catch {
            return dateString;
        }
    }

    isCancelled(order: OrderTracking): boolean {
        return order.status === 'CANCELLED';
    }

    isStepCompleted(order: OrderTracking, step: 'RECEIVED' | 'CONFIRMED' | 'DELIVERED'): boolean {
        if (order.status === 'CANCELLED') return false;
        switch (step) {
            case 'RECEIVED':
                return true;
            case 'CONFIRMED':
                return order.status === 'CONFIRMED' || order.status === 'DELIVERED';
            case 'DELIVERED':
                return order.status === 'DELIVERED';
            default:
                return false;
        }
    }

    isStepCurrent(order: OrderTracking, step: 'RECEIVED' | 'CONFIRMED' | 'DELIVERED'): boolean {
        if (order.status === 'CANCELLED') return false;
        switch (step) {
            case 'RECEIVED':
                return order.status === 'PENDING';
            case 'CONFIRMED':
                return order.status === 'CONFIRMED';
            case 'DELIVERED':
                return order.status === 'DELIVERED';
            default:
                return false;
        }
    }
}
