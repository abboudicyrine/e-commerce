import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { UnderConstructionComponent } from '@/app/shared/components/under-construction/under-construction.component';

@Component({
    selector: 'app-admins',
    standalone: true,
    imports: [CommonModule, PageHeaderComponent, UnderConstructionComponent],
    templateUrl: './admins.component.html',
    styleUrl: './admins.component.scss'
})
export class AdminsComponent {}
