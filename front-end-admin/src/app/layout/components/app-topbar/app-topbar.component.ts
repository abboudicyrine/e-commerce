import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AuthService } from '@/app/features/auth/services/auth.service';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './app-topbar.component.html',
    styleUrl: './app-topbar.component.scss'
})
export class AppTopbarComponent {
    readonly layoutService = inject(LayoutService);
    readonly authService = inject(AuthService);

    toggleDarkMode(): void {
        this.layoutService.layoutConfig.update((state) => ({
            ...state,
            darkTheme: !state.darkTheme
        }));
    }

    logout(): void {
        this.authService.logout();
    }
}
