import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-status-badge',
    standalone: true,
    imports: [CommonModule, TagModule],
    templateUrl: './status-badge.component.html',
    styleUrl: './status-badge.component.scss'
})
export class StatusBadgeComponent {
    value = input.required<string>();
    type = input<'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast'>('info');

    severity = computed(() => this.type());

    icon = computed(() => {
        switch (this.type()) {
            case 'success': return 'pi pi-check-circle';
            case 'danger': return 'pi pi-times-circle';
            case 'warn': return 'pi pi-exclamation-triangle';
            default: return 'pi pi-info-circle';
        }
    });
}
