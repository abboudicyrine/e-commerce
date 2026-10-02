import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AppMenuComponent } from '../app-menu/app-menu.component';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterModule, AppMenuComponent],
    templateUrl: './app-sidebar.component.html',
    styleUrl: './app-sidebar.component.scss'
})
export class AppSidebarComponent {}
