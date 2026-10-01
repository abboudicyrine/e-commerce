import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { OrderTrackingService } from './services/order-tracking.service';
import { OrderStatus, OrderStatusConfig, OrderTracking, ORDER_STATUS_MAP } from './models/order-tracking.model';
import { ToastService } from '@/app/core/ui/toast.service';

@Component({
    selector: 'app-order-tracking',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './order-tracking.component.html',
    styleUrl: './order-tracking.component.scss'
})
export class OrderTrackingComponent implements OnInit {

    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly trackingService = inject(OrderTrackingService);
    private readonly toastService = inject(ToastService);

    readonly isSearching = signal<boolean>(false);
    readonly hasSearched = signal<boolean>(false);
    readonly searchedPhone = signal<string>('');
    readonly orders = signal<OrderTracking[]>([]);
    readonly expandedOrderIds = signal<Set<number>>(new Set());

    trackingForm: FormGroup = this.fb.group({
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

        this.isSearching.set(true);

        this.trackingService.trackOrdersByPhone(cleanPhone)
            .pipe(finalize(() => this.isSearching.set(false)))
            .subscribe({
                next: (res) => {
                    const results = res.data || [];
                    this.orders.set(results);
                    this.hasSearched.set(true);
                    this.searchedPhone.set(cleanPhone);
                    // If exactly 1 order returned, expand it by default for quick view
                    if (results.length === 1) {
                        this.expandedOrderIds.set(new Set([results[0].id]));
                    } else {
                        this.expandedOrderIds.set(new Set());
                    }
                },
                error: (err: any) => {
                    const message = err?.error?.message || 'Impossible de rechercher vos commandes pour le moment.';
                    this.toastService.error('Erreur', message);
                }
            });
    }

    toggleOrderDetails(orderId: number): void {
        const currentSet = new Set(this.expandedOrderIds());
        if (currentSet.has(orderId)) {
            currentSet.delete(orderId);
        } else {
            currentSet.add(orderId);
        }
        this.expandedOrderIds.set(currentSet);
    }

    isOrderExpanded(orderId: number): boolean {
        return this.expandedOrderIds().has(orderId);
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
        if (price === undefined || price === null) return '0,000 DT';
        const formatted = Number(price).toFixed(3).replace('.', ',');
        return `${formatted} DT`;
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
}
