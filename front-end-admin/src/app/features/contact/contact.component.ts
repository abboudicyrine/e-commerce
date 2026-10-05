import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { AdminContactService } from './services/admin-contact.service';
import { ContactMessage } from './models/contact.model';

type FilterType = 'ALL' | 'CONTACT' | 'COMPLAINT' | 'UNREAD';

@Component({
    selector: 'app-contact',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        DialogModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        InputTextModule,
        PageHeaderComponent,
        EmptyStateComponent
    ],
    templateUrl: './contact.component.html',
    styleUrl: './contact.component.scss'
})
export class ContactComponent implements OnInit {
    readonly contactService = inject(AdminContactService);

    readonly selectedFilter = signal<FilterType>('ALL');
    readonly searchQuery = signal<string>('');
    readonly detailsDialogVisible = signal<boolean>(false);
    readonly selectedMessage = signal<ContactMessage | null>(null);

    readonly loading = this.contactService.loading;
    readonly totalCount = computed(() => this.contactService.messages().length);
    readonly contactCount = computed(() => this.contactService.messages().filter((m) => m.type === 'CONTACT').length);
    readonly complaintCount = computed(() => this.contactService.messages().filter((m) => m.type === 'COMPLAINT').length);
    readonly unreadCount = computed(() => this.contactService.unreadCount());

    readonly displayedMessages = computed(() => {
        const list = this.contactService.messages();
        const filter = this.selectedFilter();
        const query = this.searchQuery().trim().toLowerCase();

        let filtered = list;
        if (filter === 'CONTACT') {
            filtered = filtered.filter((m) => m.type === 'CONTACT');
        } else if (filter === 'COMPLAINT') {
            filtered = filtered.filter((m) => m.type === 'COMPLAINT');
        } else if (filter === 'UNREAD') {
            filtered = filtered.filter((m) => !m.read);
        }

        if (query) {
            filtered = filtered.filter((m) =>
                (m.fullName && m.fullName.toLowerCase().includes(query)) ||
                (m.email && m.email.toLowerCase().includes(query)) ||
                (m.phone && m.phone.toLowerCase().includes(query)) ||
                (m.subject && m.subject.toLowerCase().includes(query)) ||
                (m.message && m.message.toLowerCase().includes(query))
            );
        }

        return filtered;
    });

    ngOnInit(): void {
        this.loadMessages();
    }

    loadMessages(): void {
        this.contactService.loadMessages().subscribe();
    }

    setFilter(filter: FilterType): void {
        this.selectedFilter.set(filter);
    }

    openDetails(message: ContactMessage): void {
        this.selectedMessage.set(message);
        this.detailsDialogVisible.set(true);

        if (!message.read) {
            this.contactService.markAsRead(message.id).subscribe({
                next: (res) => {
                    if (res?.data) {
                        this.selectedMessage.set(res.data);
                    }
                }
            });
        }
    }
}
