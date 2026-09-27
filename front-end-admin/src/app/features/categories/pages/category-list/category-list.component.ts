import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ConfirmationService } from 'primeng/api';

import { PageHeaderComponent } from '@/app/shared/components/page-header/page-header.component';
import { ToastService } from '@/app/core/ui/toast.service';
import { CategoryService } from '../../services/category.service';
import { Category } from '../../models/category.model';

@Component({
    selector: 'app-category-list',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        TextareaModule,
        ToggleSwitchModule,
        DialogModule,
        TagModule,
        TooltipModule,
        IconFieldModule,
        InputIconModule,
        PageHeaderComponent
    ],
    templateUrl: './category-list.component.html',
    styleUrl: './category-list.component.scss'
})
export class CategoryListComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly categoryService = inject(CategoryService);
    private readonly confirmationService = inject(ConfirmationService);
    private readonly toastService = inject(ToastService);

    // Signals for local state
    categories = signal<Category[]>([]);
    selectedCategory = signal<Category | null>(null);
    dialogVisible = signal<boolean>(false);
    isEditMode = signal<boolean>(false);

    categoryForm!: FormGroup;

    ngOnInit(): void {
        this.initForm();
        this.loadCategories();
    }

    private initForm(): void {
        this.categoryForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            description: [''],
            active: [true]
        });
    }

    loadCategories(): void {
        this.categoryService.getAll().subscribe({
            next: (response) => {
                this.categories.set(response.data || []);
            }
        });
    }

    openCreateDialog(): void {
        this.selectedCategory.set(null);
        this.isEditMode.set(false);
        this.categoryForm.reset({
            name: '',
            description: '',
            active: true
        });
        this.dialogVisible.set(true);
    }

    openEditDialog(category: Category): void {
        this.selectedCategory.set(category);
        this.isEditMode.set(true);
        this.categoryForm.patchValue({
            name: category.name,
            description: category.description || '',
            active: category.active ?? true
        });
        this.dialogVisible.set(true);
    }

    closeDialog(): void {
        this.dialogVisible.set(false);
        this.selectedCategory.set(null);
    }

    saveCategory(): void {
        if (this.categoryForm.invalid) {
            this.categoryForm.markAllAsTouched();
            return;
        }

        const formValue = this.categoryForm.value;
        const payload: Partial<Category> = {
            name: formValue.name.trim(),
            description: formValue.description?.trim() || null,
            active: formValue.active ?? true
        };

        if (this.isEditMode() && this.selectedCategory()?.id) {
            const id = this.selectedCategory()!.id!;
            this.categoryService.update(id, payload).subscribe({
                next: () => {
                    this.toastService.success('Succès', 'Catégorie modifiée avec succès');
                    this.closeDialog();
                    this.loadCategories();
                }
            });
        } else {
            this.categoryService.create(payload).subscribe({
                next: () => {
                    this.toastService.success('Succès', 'Catégorie ajoutée avec succès');
                    this.closeDialog();
                    this.loadCategories();
                }
            });
        }
    }

    confirmDelete(category: Category): void {
        this.confirmationService.confirm({
            message: `Voulez-vous vraiment supprimer la catégorie "${category.name}" ?`,
            header: 'Confirmation de suppression',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Supprimer',
            rejectLabel: 'Annuler',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-text',
            accept: () => {
                if (category.id) {
                    this.categoryService.delete(category.id).subscribe({
                        next: () => {
                            this.toastService.success('Succès', 'Catégorie supprimée avec succès');
                            this.loadCategories();
                        }
                    });
                }
            }
        });
    }

    get dialogTitle(): string {
        return this.isEditMode() ? 'Modifier la catégorie' : 'Ajouter une catégorie';
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.categoryForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }
}
