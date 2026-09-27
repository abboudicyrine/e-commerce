export interface Product {
    id?: number;
    name: string;
    slug?: string;
    description?: string | null;
    price: number;
    stockQuantity: number;
    active: boolean;
    categoryId: number;
    categoryName?: string;
    createdAt?: string;
    updatedAt?: string;
}
