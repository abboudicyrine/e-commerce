import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { MenuItem } from 'primeng/api';

@Component({
    selector: 'app-page-header',
    standalone: true,
    imports: [CommonModule, RouterModule, BreadcrumbModule],
    templateUrl: './page-header.component.html',
    styleUrl: './page-header.component.scss'
})
export class PageHeaderComponent {
    title = input.required<string>();
    subtitle = input<string>();
    eyebrow = input<string>();
    items = input<MenuItem[]>([]);

    home: MenuItem = { icon: 'pi pi-home', routerLink: '/dashboard' };
}
