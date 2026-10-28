export interface Category {
    id: number;
    name: string;
    slug: string;
    description?: string;
    active: boolean;
    children?: Category[];
}
