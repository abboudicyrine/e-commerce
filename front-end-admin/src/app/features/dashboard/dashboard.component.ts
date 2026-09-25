import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, PageHeaderComponent],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {}
