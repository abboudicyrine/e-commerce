import { Component, input, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

/**
 * Reusable standalone component displaying an elegant under-construction state.
 * Inspired by the ONAS enterprise architecture pattern.
 */
@Component({
    selector: 'app-under-construction',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule],
    templateUrl: './under-construction.component.html',
    styleUrl: './under-construction.component.scss'
})
export class UnderConstructionComponent {
    private readonly router = inject(Router);
    private readonly location = inject(Location);

    title = input<string>('Module en cours de construction');
    description = input<string>('Cette fonctionnalité sera disponible prochainement.');
    secondaryMessage = input<string>('');
    icon = input<string>('pi pi-compass');
    backRoute = input<string>('/dashboard');
    backLabel = input<string>('Retour au tableau de bord');
    showBackButton = input<boolean>(true);

    goBack(): void {
        if (window.history.length > 2) {
            this.location.back();
        } else {
            this.router.navigate([this.backRoute()]);
        }
    }
}
