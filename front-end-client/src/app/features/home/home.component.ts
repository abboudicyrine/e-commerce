import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CatalogService } from '../shop/services/catalog.service';
import { CatalogProduct } from '../shop/models/catalog-product.model';
import { Category } from '../shop/models/category.model';
import { ProductCardComponent } from '../shop/components/product-card/product-card.component';

export interface HeroSlide {
    image: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaLink: string;
}

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, RouterModule, ProductCardComponent],
    templateUrl: './home.component.html',
    styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
    private readonly catalogService = inject(CatalogService);
    private readonly destroyRef = inject(DestroyRef);

    // Hero Carousel state
    readonly activeSlideIndex = signal<number>(0);
    readonly isPaused = signal<boolean>(false);

    readonly slides: HeroSlide[] = [
        {
            image: 'assets/brand/editorial/accueil.webp',
            eyebrow: 'HAUTE MAROQUINERIE',
            title: 'MAISON M',
            subtitle: "L'élégance dans le détail.",
            ctaLabel: 'DÉCOUVRIR LA COLLECTION',
            ctaLink: '/shop'
        },
        {
            image: 'assets/brand/editorial/accueil2.webp',
            eyebrow: 'SAVOIR-FAIRE ARTISANAL',
            title: "L'EXCELLENCE DU CUIR",
            subtitle: 'Matières nobles et finitions soignées.',
            ctaLabel: 'EXPLORER LA BOUTIQUE',
            ctaLink: '/shop'
        },
        {
            image: 'assets/brand/editorial/accueil3.webp',
            eyebrow: 'CRÉATIONS INTEMPORELLES',
            title: "L'ALLURE DISTINGUÉE",
            subtitle: "Des pièces d'exception pensées avec élégance.",
            ctaLabel: 'VOIR LA COLLECTION',
            ctaLink: '/shop'
        }
    ];

    // Catalog state
    readonly featuredProducts = signal<CatalogProduct[]>([]);
    readonly isLoadingProducts = signal<boolean>(true);

    readonly categories = signal<Category[]>([]);
    readonly isLoadingCategories = signal<boolean>(true);

    private autoplayIntervalId: any = null;

    ngOnInit(): void {
        this.setupReducedMotionListener();
        this.startAutoplay();
        this.loadFeaturedProducts();
        this.loadCategories();

        this.destroyRef.onDestroy(() => {
            this.stopAutoplay();
        });
    }

    // Carousel actions (Manual navigation remains fully available)
    goToSlide(index: number): void {
        if (index >= 0 && index < this.slides.length) {
            this.activeSlideIndex.set(index);
        }
    }

    nextSlide(): void {
        this.activeSlideIndex.update((curr) => (curr + 1) % this.slides.length);
    }

    prevSlide(): void {
        this.activeSlideIndex.update((curr) => (curr - 1 + this.slides.length) % this.slides.length);
    }

    pauseAutoplay(): void {
        this.isPaused.set(true);
    }

    resumeAutoplay(): void {
        this.isPaused.set(false);
    }

    private checkReducedMotion(): boolean {
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
        return false;
    }

    private setupReducedMotionListener(): void {
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            const listener = (event: MediaQueryListEvent) => {
                if (event.matches) {
                    this.stopAutoplay();
                } else {
                    this.startAutoplay();
                }
            };
            if (mediaQuery.addEventListener) {
                mediaQuery.addEventListener('change', listener);
                this.destroyRef.onDestroy(() => {
                    mediaQuery.removeEventListener('change', listener);
                });
            }
        }
    }

    private startAutoplay(): void {
        // Respect system accessibility setting: do NOT force automatic motion if reduced motion requested
        if (this.checkReducedMotion()) {
            return;
        }
        this.stopAutoplay();
        this.autoplayIntervalId = setInterval(() => {
            if (!this.isPaused()) {
                this.nextSlide();
            }
        }, 6000);
    }

    private stopAutoplay(): void {
        if (this.autoplayIntervalId) {
            clearInterval(this.autoplayIntervalId);
            this.autoplayIntervalId = null;
        }
    }

    private loadFeaturedProducts(): void {
        this.isLoadingProducts.set(true);
        this.catalogService.getProducts().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    // Display up to 4 selected products for balanced editorial grid
                    this.featuredProducts.set(res.data.slice(0, 4));
                }
                this.isLoadingProducts.set(false);
            },
            error: () => {
                this.isLoadingProducts.set(false);
            }
        });
    }

    private loadCategories(): void {
        this.isLoadingCategories.set(true);
        this.catalogService.getCategories().subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    this.categories.set(res.data.filter((cat) => cat.active));
                }
                this.isLoadingCategories.set(false);
            },
            error: () => {
                this.isLoadingCategories.set(false);
            }
        });
    }
}
