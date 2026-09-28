import { Injectable, computed, inject, signal } from '@angular/core';
import { CartItem } from '../models/cart-item.model';
import { ToastService } from '@/app/core/ui/toast.service';

const CART_STORAGE_KEY = 'maison_m_cart';

@Injectable({
    providedIn: 'root'
})
export class CartService {
    private readonly toastService = inject(ToastService);

    readonly items = signal<CartItem[]>(this.loadInitialItems());

    readonly totalItems = computed(() => {
        return this.items().reduce((acc, item) => acc + item.quantity, 0);
    });

    readonly subtotal = computed(() => {
        return this.items().reduce((acc, item) => acc + item.price * item.quantity, 0);
    });

    readonly formattedSubtotal = computed(() => {
        return this.formatPrice(this.subtotal());
    });

    readonly isEmpty = computed(() => {
        return this.items().length === 0;
    });

    /**
     * Ajoute un produit au panier ou incrémente sa quantité.
     * VÉRIFICATION UX UNIQUEMENT : Le backend reste la seule autorité lors du checkout.
     */
    addItem(item: Omit<CartItem, 'quantity'> & { quantity?: number }): boolean {
        const qtyToAdd = item.quantity && item.quantity > 0 ? item.quantity : 1;
        const availableStock = item.stockQuantity ?? 0;

        if (availableStock <= 0) {
            this.toastService.error('Rupture de stock', 'Ce produit n\'est plus disponible');
            return false;
        }

        const currentItems = [...this.items()];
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
     * Augmente la quantité d'un article dans la limite du stock connu.
     */
    increaseQuantity(productId: number): boolean {
        const currentItems = [...this.items()];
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
     * Diminue la quantité d'un article sans descendre en dessous de 1.
     */
    decreaseQuantity(productId: number): boolean {
        const currentItems = [...this.items()];
        const index = currentItems.findIndex((i) => i.productId === productId);

        if (index === -1) {
            return false;
        }

        const item = currentItems[index];

        if (item.quantity <= 1) {
            // Règle métier UX : le bouton - reste inopérant à 1, suppression explicite requise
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
     * Supprime un article du panier.
     */
    removeItem(productId: number): void {
        const filtered = this.items().filter((i) => i.productId !== productId);
        this.updateItems(filtered);
        this.toastService.info('Panier', 'Produit retiré du panier');
    }

    /**
     * Vide complètement le panier.
     */
    clearCart(notify = true): void {
        this.updateItems([]);
        if (notify) {
            this.toastService.info('Panier', 'Panier vidé');
        }
    }

    /**
     * Vérifie si un produit est présent dans le panier.
     */
    isInCart(productId: number): boolean {
        return this.items().some((i) => i.productId === productId);
    }

    /**
     * Récupère un article spécifique du panier.
     */
    getItem(productId: number): CartItem | undefined {
        return this.items().find((i) => i.productId === productId);
    }

    /**
     * Formate un montant en Dinars Tunisiens (3 décimales).
     */
    formatPrice(amount: number): string {
        return (
            new Intl.NumberFormat('fr-TN', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3
            }).format(amount) + ' DT'
        );
    }

    private updateItems(newItems: CartItem[]): void {
        this.items.set(newItems);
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

            // Validation minimale de chaque élément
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
