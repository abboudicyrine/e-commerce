export type ContactMessageType = 'CONTACT' | 'COMPLAINT';

export interface ContactMessage {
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
