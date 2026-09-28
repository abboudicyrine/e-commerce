export interface CartItem {
    productId: number;
    slug: string;
    name: string;
    price: number;
    imageUrl: string | null;
    quantity: number;
    stockQuantity: number;
    categoryName?: string;
}
