import { Component, OnInit, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitemComponent } from '../app-menuitem/app-menuitem.component';
import { AdminContactService } from '@/app/features/contact/services/admin-contact.service';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitemComponent, RouterModule],
    templateUrl: './app-menu.component.html',
    styleUrl: './app-menu.component.scss'
})
export class AppMenuComponent implements OnInit {
    private readonly contactService = inject(AdminContactService);

    model: MenuItem[] = [];

    constructor() {
        effect(() => {
            const count = this.contactService.unreadCount();
            this.buildMenu(count);
        });
    }

    ngOnInit(): void {
        this.contactService.loadUnreadCount().subscribe();
    }

    private buildMenu(unreadCount: number): void {
        this.model = [
            {
                label: 'Tableau de bord',
                items: [
                    { label: 'Tableau de bord', icon: 'pi pi-fw pi-home', routerLink: ['/dashboard'] }
                ]
            },
            {
                label: 'Catalogue',
                items: [
                    { label: 'Catégories', icon: 'pi pi-fw pi-tags', routerLink: ['/categories'] },
                    { label: 'Produits', icon: 'pi pi-fw pi-box', routerLink: ['/products'] }
                ]
            },
            {
                label: 'Commerce',
                items: [
                    { label: 'Commandes', icon: 'pi pi-fw pi-shopping-bag', routerLink: ['/orders'] },
                    { label: 'Stock', icon: 'pi pi-fw pi-database', routerLink: ['/stock'] },
                    { label: 'Ventes', icon: 'pi pi-fw pi-chart-line', routerLink: ['/sales'] }
                ]
            },
            {
                label: 'Service Client',
                items: [
                    { label: 'Notifications', icon: 'pi pi-fw pi-bell', routerLink: ['/notifications'] },
                    {
                        label: 'Contacts',
                        icon: 'pi pi-fw pi-envelope',
                        routerLink: ['/contact'],
                        badge: unreadCount > 0 ? String(unreadCount) : undefined
                    }
                ]
            },
            {
                label: 'Administration',
                items: [
                    { label: 'Administrateurs', icon: 'pi pi-fw pi-users', routerLink: ['/admins'] }
                ]
            }
        ];
    }
}
