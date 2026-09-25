import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoaderStore } from '@/app/core/ui/loader.store';

@Component({
    selector: 'app-top-progress-bar',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './top-progress-bar.component.html',
    styleUrl: './top-progress-bar.component.scss'
})
export class TopProgressBarComponent {
    protected readonly loader = inject(LoaderStore);
}
