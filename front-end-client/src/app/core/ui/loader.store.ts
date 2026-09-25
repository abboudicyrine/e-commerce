import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoaderStore {
    private readonly _count = signal(0);
    private readonly _overlayVisible = signal(false);
    private timer: ReturnType<typeof setTimeout> | null = null;

    // Immediate loading state for thin progress bar
    readonly progressBarActive = computed(() => this._count() > 0);

    // Delayed loading state for full-page overlay (avoids flicker on fast APIs)
    readonly overlayVisible = this._overlayVisible.asReadonly();

    start(delayMs = 400): void {
        this._count.update((c) => c + 1);

        if (this._count() === 1 && !this._overlayVisible()) {
            if (this.timer) clearTimeout(this.timer);
            this.timer = setTimeout(() => {
                if (this._count() > 0) {
                    this._overlayVisible.set(true);
                }
            }, delayMs);
        }
    }

    stop(): void {
        this._count.update((c) => (c > 0 ? c - 1 : 0));

        if (this._count() === 0) {
            if (this.timer) {
                clearTimeout(this.timer);
                this.timer = null;
            }
            this._overlayVisible.set(false);
        }
    }

    reset(): void {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this._count.set(0);
        this._overlayVisible.set(false);
    }
}
