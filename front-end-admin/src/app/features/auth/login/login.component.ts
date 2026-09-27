import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../services/auth.service';
import { ToastService } from '@/app/core/ui/toast.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        MessageModule
    ],
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly toast = inject(ToastService);

    loginForm!: FormGroup;
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    showPassword = signal(false);

    private returnUrl = '/dashboard';

    ngOnInit(): void {
        this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';

        if (this.authService.isAuthenticated()) {
            this.router.navigateByUrl(this.returnUrl);
            return;
        }

        this.loginForm = this.fb.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required]]
        });
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.loginForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    togglePasswordVisibility(): void {
        this.showPassword.update((val) => !val);
    }

    onSubmit(): void {
        if (this.loginForm.invalid) {
            this.loginForm.markAllAsTouched();
            return;
        }

        this.loading.set(true);
        this.errorMessage.set(null);

        this.authService.login(this.loginForm.value).subscribe({
            next: () => {
                this.loading.set(false);
                this.toast.success('Connexion réussie', 'Bienvenue dans le panneau d\'administration.');
                this.router.navigateByUrl(this.returnUrl);
            },
            error: (err) => {
                this.loading.set(false);
                const msg = err?.error?.message || 'Identifiants invalides ou service indisponible.';
                this.errorMessage.set(msg);
            }
        });
    }
}
