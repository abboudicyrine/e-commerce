export interface ProductImage {
    id: number;
    productId: number;
    fileName: string;
    url: string;
    mainImage: boolean;
    displayOrder: number;
    createdAt?: string;
}
