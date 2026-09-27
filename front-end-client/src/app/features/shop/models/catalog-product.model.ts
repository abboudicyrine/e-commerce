export interface CatalogProduct {
    id: number;
    name: string;
    slug: string;
    description?: string;
    price: number;
    stockQuantity: number;
    active: boolean;
    categoryId: number;
    categoryName?: string;
    categorySlug?: string;
    mainImageUrl?: string | null;
    createdAt?: string;
}
