import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

export type BadgeSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';

/**
 * Reusable, presentational status badge component.
 * Follows Angular 21 signal input conventions and encapsulating PrimeNG Tag.
 */
@Component({
    selector: 'app-status-badge',
    standalone: true,
    imports: [CommonModule, TagModule],
    templateUrl: './status-badge.component.html',
    styleUrl: './status-badge.component.scss'
})
export class StatusBadgeComponent {
    /** Primary status code or value (e.g. 'PENDING', 'CONFIRMED', 'CANCELLED') */
    status = input<string | null | undefined>();

    /** Legacy / fallback value input */
    value = input<string | null | undefined>();

    /** Optional explicit display label. If not provided, derived from status or value. */
    label = input<string | null | undefined>();

    /** Optional explicit severity type */
    type = input<BadgeSeverity | 'error' | null | undefined>();

    /** Alias for type / severity */
    severity = input<BadgeSeverity | 'error' | null | undefined>();

    /** Optional explicit PrimeIcons class */
    icon = input<string | null | undefined>();

    /** Rounded pill display (default: true) */
    rounded = input<boolean>(true);

    private readonly effectiveStatus = computed(() => {
        return (this.status() ?? this.value() ?? '').trim();
    });

    readonly displayLabel = computed(() => {
        const explicitLabel = this.label();
        if (explicitLabel) {
            return explicitLabel;
        }

        const raw = this.effectiveStatus();
        switch (raw.toUpperCase()) {
            case 'PENDING':
                return 'En attente';
            case 'CONFIRMED':
                return 'Confirmée';
            case 'DELIVERED':
                return 'Livrée';
            case 'CANCELLED':
                return 'Annulée';
            default:
                return raw;
        }
    });

    readonly computedSeverity = computed<BadgeSeverity>(() => {
        const explicit = this.severity() ?? this.type();
        if (explicit) {
            return explicit === 'error' ? 'danger' : explicit;
        }

        const raw = this.effectiveStatus().toUpperCase();
        switch (raw) {
            case 'CONFIRMED':
                return 'success';
            case 'DELIVERED':
                return 'info';
            case 'CANCELLED':
                return 'danger';
            case 'PENDING':
                return 'warn';
            default:
                return 'info';
        }
    });

    readonly computedIcon = computed<string>(() => {
        const explicitIcon = this.icon();
        if (explicitIcon !== undefined && explicitIcon !== null) {
            return explicitIcon;
        }

        const raw = this.effectiveStatus().toUpperCase();
        switch (raw) {
            case 'CONFIRMED':
                return 'pi pi-check-circle';
            case 'DELIVERED':
                return 'pi pi-truck';
            case 'CANCELLED':
                return 'pi pi-times-circle';
            case 'PENDING':
                return 'pi pi-clock';
            default:
                switch (this.computedSeverity()) {
                    case 'success':
                        return 'pi pi-check-circle';
                    case 'danger':
                        return 'pi pi-times-circle';
                    case 'warn':
                        return 'pi pi-exclamation-triangle';
                    default:
                        return 'pi pi-info-circle';
                }
        }
    });
}
