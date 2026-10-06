export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    token: string;
    tokenType: string;
    expiresIn: number;
    adminId: number;
    email: string;
}

export interface AdminUser {
    id: number;
    email: string;
    active: boolean;
    createdAt?: string;
    updatedAt?: string;
}
