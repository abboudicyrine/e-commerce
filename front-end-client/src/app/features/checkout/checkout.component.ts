import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { MoneyFormatPipe } from '@/app/shared/pipes/money-format.pipe';
import { CartStore } from '@/app/features/cart/store/cart.store';
import { CheckoutStore } from './store/checkout.store';
import { CreateOrderRequest, OrderDto } from './models/checkout.model';

@Component({
    selector: 'app-checkout',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule, EmptyStateComponent, MoneyFormatPipe],
    templateUrl: './checkout.component.html',
    styleUrl: './checkout.component.scss'
})
export class CheckoutComponent {
    private readonly fb = inject(FormBuilder);
    readonly checkoutStore = inject(CheckoutStore);
    readonly cartStore = inject(CartStore);

    // Readonly aliases for template compatibility
    readonly cartService = this.cartStore;
    readonly isSubmitting = this.checkoutStore.submitting;
    readonly confirmedOrder = this.checkoutStore.confirmedOrder;

    readonly governorates: string[] = [
        'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa',
        'Jendouba', 'Kairouan', 'Kasserine', 'Kébili', 'Le Kef', 'Mahdia',
        'Manouba', 'Médenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid',
        'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan'
    ];

    readonly checkoutForm: FormGroup = this.fb.group({
        firstName: ['', [Validators.required, Validators.maxLength(75)]],
        lastName: ['', [Validators.required, Validators.maxLength(75)]],
        phone: ['', [Validators.required, Validators.pattern(/^[0-9+ ]{8,20}$/)]],
        email: ['', [Validators.email, Validators.maxLength(150)]],
        governorate: ['', [Validators.required]],
        address: ['', [Validators.required, Validators.minLength(5)]],
        postalCode: ['', [Validators.maxLength(10)]],
        notes: ['', [Validators.maxLength(500)]]
    });

    isFieldInvalid(name: string): boolean {
        const control = this.checkoutForm.get(name);
        return !!(control && control.invalid && (control.dirty || control.touched));
    }

    formatPrice(amount: number): string {
        return this.cartStore.formatPrice(amount);
    }

    getOrderReference(order: OrderDto): string {
        return `CMD-2026-${String(order.id).padStart(4, '0')}`;
    }

    onSubmit(): void {
        if (this.isSubmitting()) {
            return;
        }

        if (this.cartStore.isEmpty()) {
            return;
        }

        if (this.checkoutForm.invalid) {
            this.checkoutForm.markAllAsTouched();
            return;
        }

        const val = this.checkoutForm.value;
        const deliveryAddressParts = [
            val.address?.trim(),
            val.governorate,
            val.postalCode?.trim()
        ].filter(Boolean);

        const payload: CreateOrderRequest = {
            customerName: `${val.firstName?.trim()} ${val.lastName?.trim()}`,
            customerPhone: val.phone?.trim() ?? '',
            customerEmail: val.email?.trim() || null,
            deliveryAddress: deliveryAddressParts.join(', '),
            notes: val.notes?.trim() || null,
            items: this.cartStore.items().map((item) => ({
                productId: item.productId,
                quantity: item.quantity
            }))
        };

        this.checkoutStore.submitOrder(payload, () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}
