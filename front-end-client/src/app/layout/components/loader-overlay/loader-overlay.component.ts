import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

@Component({
    selector: 'app-loader-overlay',
    standalone: true,
    imports: [CommonModule, ProgressSpinnerModule],
    templateUrl: './loader-overlay.component.html',
    styleUrl: './loader-overlay.component.scss'
})
export class LoaderOverlayComponent {
    label = input<string>('Chargement de la boutique...');
}
