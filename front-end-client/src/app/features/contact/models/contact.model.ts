export type ContactMessageType = 'CONTACT' | 'COMPLAINT';

export interface ContactMessageRequest {
    type: ContactMessageType;
    fullName: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
}

export interface ContactMessageResponse {
    id: number;
    type: ContactMessageType;
    fullName: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
    read: boolean;
    createdAt: string;
}
