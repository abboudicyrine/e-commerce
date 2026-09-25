import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@/app/shared/components/empty-state/empty-state.component';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-cart',
    standalone: true,
    imports: [CommonModule, RouterModule, PageHeaderComponent, EmptyStateComponent, ButtonModule],
    templateUrl: './cart.component.html',
    styleUrl: './cart.component.scss'
})
export class CartComponent {}
