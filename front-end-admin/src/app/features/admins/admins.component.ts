import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';

@Component({
    selector: 'app-admins',
    standalone: true,
    imports: [CommonModule, PageHeaderComponent, EmptyStateComponent],
    templateUrl: './admins.component.html',
    styleUrl: './admins.component.scss'
})
export class AdminsComponent {}
