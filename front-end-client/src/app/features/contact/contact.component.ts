import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-contact',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './contact.component.html',
    styleUrl: './contact.component.scss'
})
export class ContactComponent {
    private readonly fb = inject(FormBuilder);

    readonly isSubmitting = signal<boolean>(false);
    readonly isSubmitted = signal<boolean>(false);

    readonly contactForm: FormGroup = this.fb.group({
        fullName: ['', [Validators.required, Validators.maxLength(100)]],
        email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
        phone: ['', [Validators.pattern(/^[0-9+ ]{8,20}$/)]],
        subject: ['', [Validators.required, Validators.maxLength(150)]],
        message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]]
    });

    isFieldInvalid(name: string): boolean {
        const control = this.contactForm.get(name);
        return !!(control && control.invalid && (control.dirty || control.touched));
    }

    onSubmit(): void {
        if (this.contactForm.invalid) {
            this.contactForm.markAllAsTouched();
            return;
        }

        this.isSubmitting.set(true);

        // Simulation d'envoi UI sans écriture backend (conforme DB safety)
        setTimeout(() => {
            this.isSubmitting.set(false);
            this.isSubmitted.set(true);
            this.contactForm.reset();
        }, 600);
    }

    resetForm(): void {
        this.isSubmitted.set(false);
        this.contactForm.reset();
    }
}
