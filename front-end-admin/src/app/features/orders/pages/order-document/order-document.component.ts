import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { OrderService } from '../../services/order.service';
import { Order, OrderStatus, getTotalArticleCount, formatOrderReference } from '../../models/order.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';

@Component({
    selector: 'app-order-document',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        TooltipModule,
        MoneyFormatPipe
    ],
    templateUrl: './order-document.component.html',
    styleUrl: './order-document.component.scss'
})
export class OrderDocumentComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly orderService = inject(OrderService);
    private readonly toastService = inject(ToastService);

    order = signal<Order | null>(null);
    loading = signal<boolean>(true);
    errorMessage = signal<string | null>(null);

    reference = computed(() => formatOrderReference(this.order()));
    totalArticles = computed(() => getTotalArticleCount(this.order()?.items));

    ngOnInit(): void {
        const idParam = this.route.snapshot.paramMap.get('id');
        if (!idParam) {
            this.errorMessage.set('Identifiant de commande manquant.');
            this.loading.set(false);
            return;
        }

        const orderId = Number(idParam);
        if (isNaN(orderId)) {
            this.errorMessage.set('Identifiant de commande invalide.');
            this.loading.set(false);
            return;
        }

        this.loadOrder(orderId);
    }

    private loadOrder(id: number): void {
        this.loading.set(true);
        this.orderService.getById(id).subscribe({
            next: (res) => {
                this.loading.set(false);
                if (res.data) {
                    this.order.set(res.data);
                } else {
                    this.errorMessage.set('Commande introuvable.');
                }
            },
            error: () => {
                this.loading.set(false);
                this.errorMessage.set('Impossible de charger la commande.');
            }
        });
    }

    getStatusLabel(status?: OrderStatus): string {
        switch (status) {
            case 'CONFIRMED':
                return 'Confirmée';
            case 'DELIVERED':
                return 'Livrée';
            case 'CANCELLED':
                return 'Annulée';
            case 'PENDING':
            default:
                return 'En attente';
        }
    }

    print(): void {
        window.print();
    }

    goBack(): void {
        this.router.navigate(['/orders']);
    }
}
