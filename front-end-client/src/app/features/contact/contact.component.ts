import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ContactService } from './services/contact.service';
import { ContactMessageRequest, ContactMessageType } from './models/contact.model';

@Component({
    selector: 'app-contact',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './contact.component.html',
    styleUrl: './contact.component.scss'
})
export class ContactComponent {
    private readonly fb = inject(FormBuilder);
    private readonly contactService = inject(ContactService);

    readonly isSubmitting = signal<boolean>(false);
    readonly isSubmitted = signal<boolean>(false);
    readonly errorMessage = signal<string | null>(null);

    readonly contactForm: FormGroup = this.fb.group({
        type: ['CONTACT' as ContactMessageType, [Validators.required]],
        fullName: ['', [Validators.required, Validators.maxLength(100)]],
        email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
        phone: ['', [Validators.pattern(/^[0-9+ ]{8,20}$/)]],
        subject: ['', [Validators.required, Validators.maxLength(150)]],
        message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]]
    });

    setType(type: ContactMessageType): void {
        this.contactForm.patchValue({ type });
    }

    isFieldInvalid(name: string): boolean {
        const control = this.contactForm.get(name);
        return !!(control && control.invalid && (control.dirty || control.touched));
    }

    onSubmit(): void {
        if (this.contactForm.invalid) {
            this.contactForm.markAllAsTouched();
            return;
        }

        this.errorMessage.set(null);
        this.isSubmitting.set(true);

        const raw = this.contactForm.getRawValue();
        const payload: ContactMessageRequest = {
            type: raw.type,
            fullName: (raw.fullName || '').trim(),
            email: (raw.email || '').trim(),
            phone: raw.phone && raw.phone.trim() ? raw.phone.trim() : null,
            subject: (raw.subject || '').trim(),
            message: (raw.message || '').trim()
        };

        this.contactService.sendMessage(payload).subscribe({
            next: () => {
                this.isSubmitting.set(false);
                this.isSubmitted.set(true);
                this.contactForm.reset({
                    type: 'CONTACT',
                    fullName: '',
                    email: '',
                    phone: '',
                    subject: '',
                    message: ''
                });
            },
            error: (err) => {
                this.isSubmitting.set(false);
                const message = err?.error?.message || "Une erreur est survenue lors de l'envoi de votre message. Veuillez réessayer.";
                this.errorMessage.set(message);
            }
        });
    }

    resetForm(): void {
        this.isSubmitted.set(false);
        this.errorMessage.set(null);
        this.contactForm.reset({
            type: 'CONTACT',
            fullName: '',
            email: '',
            phone: '',
            subject: '',
            message: ''
        });
    }
}
