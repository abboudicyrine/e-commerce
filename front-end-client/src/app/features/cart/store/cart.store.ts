import { Injectable, computed, inject, signal } from '@angular/core';
import { CartItem } from '../models/cart-item.model';
import { ToastService } from '@/app/core/ui/toast.service';
import { formatMoney } from '@/app/shared/pipes/money-format.pipe';

export const CART_STORAGE_KEY = 'maison_m_cart';

/**
 * Signal-based Store managing shopping cart state and local persistence.
 * Follows the ONAS Angular 21 Signal Store pattern with private writable state
 * and public readonly selectors.
 */
@Injectable({
    providedIn: 'root'
})
export class CartStore {
    private readonly toastService = inject(ToastService);

    // Private writable signals
    private readonly _items = signal<CartItem[]>(this.loadInitialItems());

    // Public readonly state selectors
    readonly items = this._items.asReadonly();

    // Derived reactive state (computed)
    readonly totalItems = computed<number>(() => {
        return this._items().reduce((acc, item) => acc + item.quantity, 0);
    });

    readonly subtotal = computed<number>(() => {
        return this._items().reduce((acc, item) => acc + item.price * item.quantity, 0);
    });

    readonly formattedSubtotal = computed<string>(() => {
        return formatMoney(this.subtotal());
    });

    readonly isEmpty = computed<boolean>(() => {
        return this._items().length === 0;
    });

    /**
     * Adds an item to the cart or increments its quantity within available stock limits.
     * Note: Purely UX guardrails; backend remains authoritative on checkout.
     */
    addItem(item: Omit<CartItem, 'quantity'> & { quantity?: number }): boolean {
        const qtyToAdd = item.quantity && item.quantity > 0 ? item.quantity : 1;
        const availableStock = item.stockQuantity ?? 0;

        if (availableStock <= 0) {
            this.toastService.error('Rupture de stock', "Ce produit n'est plus disponible");
            return false;
        }

        const currentItems = [...this._items()];
        const existingIndex = currentItems.findIndex((i) => i.productId === item.productId);

        if (existingIndex > -1) {
            const existing = currentItems[existingIndex];
            const maxAllowed = existing.stockQuantity;

            if (existing.quantity >= maxAllowed) {
                this.toastService.warn('Panier', 'Quantité maximale disponible atteinte');
                return false;
            }

            const newQty = Math.min(existing.quantity + qtyToAdd, maxAllowed);
            const reachedMax = newQty === maxAllowed && existing.quantity + qtyToAdd > maxAllowed;

            currentItems[existingIndex] = {
                ...existing,
                quantity: newQty
            };

            this.updateItems(currentItems);

            if (reachedMax) {
                this.toastService.warn('Panier', 'Quantité maximale disponible atteinte');
            } else {
                this.toastService.success('Panier', 'Produit ajouté au panier');
            }

            return true;
        } else {
            const initialQty = Math.min(qtyToAdd, availableStock);
            const newItem: CartItem = {
                productId: item.productId,
                slug: item.slug,
                name: item.name,
                price: item.price,
                imageUrl: item.imageUrl ?? null,
                quantity: initialQty,
                stockQuantity: availableStock,
                categoryName: item.categoryName
            };

            currentItems.push(newItem);
            this.updateItems(currentItems);
            this.toastService.success('Panier', 'Produit ajouté au panier');
            return true;
        }
    }

    /**
     * Increments the quantity of an item up to its known stock limit.
     */
    increaseQuantity(productId: number): boolean {
        const currentItems = [...this._items()];
        const index = currentItems.findIndex((i) => i.productId === productId);

        if (index === -1) {
            return false;
        }

        const item = currentItems[index];

        if (item.quantity >= item.stockQuantity) {
            this.toastService.warn('Panier', 'Quantité maximale disponible atteinte');
            return false;
        }

        currentItems[index] = {
            ...item,
            quantity: item.quantity + 1
        };

        this.updateItems(currentItems);
        return true;
    }

    /**
     * Decrements the quantity of an item without dropping below 1.
     */
    decreaseQuantity(productId: number): boolean {
        const currentItems = [...this._items()];
        const index = currentItems.findIndex((i) => i.productId === productId);

        if (index === -1) {
            return false;
        }

        const item = currentItems[index];

        if (item.quantity <= 1) {
            // UX rule: minus button disabled at 1, explicit removal required
            return false;
        }

        currentItems[index] = {
            ...item,
            quantity: item.quantity - 1
        };

        this.updateItems(currentItems);
        return true;
    }

    /**
     * Removes an item from the cart.
     */
    removeItem(productId: number): void {
        const filtered = this._items().filter((i) => i.productId !== productId);
        this.updateItems(filtered);
        this.toastService.info('Panier', 'Produit retiré du panier');
    }

    /**
     * Completely clears the cart.
     */
    clearCart(notify: boolean = true): void {
        this.updateItems([]);
        if (notify) {
            this.toastService.info('Panier', 'Panier vidé');
        }
    }

    /**
     * Checks if a product exists in the cart.
     */
    isInCart(productId: number): boolean {
        return this._items().some((i) => i.productId === productId);
    }

    /**
     * Retrieves an item from the cart.
     */
    getItem(productId: number): CartItem | undefined {
        return this._items().find((i) => i.productId === productId);
    }

    /**
     * Presentational helper for monetary formatting.
     */
    formatPrice(amount: number): string {
        return formatMoney(amount);
    }

    private updateItems(newItems: CartItem[]): void {
        this._items.set(newItems);
        this.saveToStorage(newItems);
    }

    private saveToStorage(items: CartItem[]): void {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
            }
        } catch (e) {
            console.error('Erreur lors de la sauvegarde du panier dans localStorage', e);
        }
    }

    private loadInitialItems(): CartItem[] {
        try {
            if (typeof window === 'undefined' || !window.localStorage) {
                return [];
            }

            const raw = window.localStorage.getItem(CART_STORAGE_KEY);
            if (!raw) {
                return [];
            }

            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return [];
            }

            // Minimal validation of each restored item
            return parsed.filter((item): item is CartItem => {
                return (
                    typeof item === 'object' &&
                    item !== null &&
                    typeof item.productId === 'number' &&
                    typeof item.name === 'string' &&
                    typeof item.price === 'number' &&
                    typeof item.quantity === 'number' &&
                    item.quantity > 0 &&
                    typeof item.stockQuantity === 'number' &&
                    typeof item.slug === 'string'
                );
            });
        } catch (e) {
            console.warn('Données de panier localStorage corrompues ou invalides, réinitialisation', e);
            try {
                window.localStorage.removeItem(CART_STORAGE_KEY);
            } catch {
                // ignore
            }
            return [];
        }
    }
}
