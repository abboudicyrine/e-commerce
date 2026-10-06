import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class ToastService {
    private readonly messageService = inject(MessageService);
    private readonly lastToastTimes = new Map<string, number>();
    private readonly DEDUP_COOLDOWN_MS = 2000;

    private shouldEmit(severity: string, summary: string, detail?: string): boolean {
        const key = `${severity}:${summary}:${detail || ''}`;
        const now = Date.now();
        const last = this.lastToastTimes.get(key) || 0;
        if (now - last > this.DEDUP_COOLDOWN_MS) {
            this.lastToastTimes.set(key, now);
            return true;
        }
        return false;
    }

    success(summary: string, detail?: string): void {
        this.messageService.add({ severity: 'success', summary, detail });
    }

    info(summary: string, detail?: string): void {
        this.messageService.add({ severity: 'info', summary, detail });
    }

    warn(summary: string, detail?: string): void {
        this.messageService.add({ severity: 'warn', summary, detail });
    }

    error(summary: string, detail?: string): void {
        if (this.shouldEmit('error', summary, detail)) {
            this.messageService.add({ severity: 'error', summary, detail });
        }
    }

    clear(): void {
        this.messageService.clear();
    }
}
