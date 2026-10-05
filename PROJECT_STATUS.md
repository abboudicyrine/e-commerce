# E-Commerce Project Status

**Current Phase:** Dashboard Admin V1 Completed -> Transition to Admin Order Confirmation / Mail  
**Backend:** `ecommerce-api` (Spring Boot 3 / Java 21 / PostgreSQL)  
**Frontends:** `front-end-admin` & `front-end-client` (Angular 21 / PrimeNG 21 / Tailwind v4)  


---

## 1. Global Architecture

```text
front-end-client (Storefront)
       ↓
     REST
       ↓
back-end / Spring Boot (ecommerce-api)
       ↓
   PostgreSQL

front-end-admin (Back-office)
       ↓
     REST
       ↓
back-end / Spring Boot (ecommerce-api)
       ↓
   PostgreSQL
```

Repository structure:

```text
e-commerce/
├── back-end/
│   └── ecommerce-api/      # Spring Boot 3 API
├── front-end-admin/        # Angular 21 back-office (PrimeNG 21, Tailwind v4)
└── front-end-client/       # Angular 21 storefront (PrimeNG 21, Tailwind v4)
```

---

## 2. Backend Technical Rules

* **Java 21**, **Spring Boot 3**, **Maven**.
* **PostgreSQL** for relational persistence.
* **Spring Data JPA** with Hibernate.
* **Spring Validation** (`jakarta.validation.*`).
* **Spring Security**:
  * Configured via security filter chains.
  * Public endpoints: `/api/public/**`.
  * Auth endpoints: `/api/auth/**`.
  * Admin endpoints: `/api/admin/**`.
* **REST API** with explicit DTOs.
* **No direct JPA entities exposed** through REST controllers.
* **Manual mappers**: explicit mapping methods, no MapStruct in MVP.
* `BigDecimal` strictly used for all monetary values (`Product.price`, `OrderItem.unitPrice`, `OrderItem.lineTotal`, `Order.totalAmount`).
* **Single configuration source**: `src/main/resources/application.properties`.
* **Testing**: 149 automated integration and unit tests passing against real PostgreSQL. No H2.

---

## 3. Completed Backend Modules

### Common Foundation — DONE
* Standardized API responses: `ApiResponse<T>`, `ApiError`.
* Global exception handling: `GlobalExceptionHandler`, `BusinessException` (HTTP 400), `ResourceNotFoundException` (HTTP 404).
* Local file storage service: `LocalFileStorageService`.

### Category Module — DONE
* Complete CRUD endpoints:
  * `POST   /api/admin/categories`
  * `GET    /api/admin/categories`
  * `GET    /api/admin/categories/{id}`
  * `PUT    /api/admin/categories/{id}`
  * `DELETE /api/admin/categories/{id}`
* Unique automatic slug generation.
* Support for active/inactive status and automatic timestamps (`createdAt`, `updatedAt`).

### Product Module — DONE
* Complete CRUD endpoints:
  * `POST   /api/admin/products`
  * `GET    /api/admin/products`
  * `GET    /api/admin/products/{id}`
  * `PUT    /api/admin/products/{id}`
  * `DELETE /api/admin/products/{id}`
* Automatic slug generation.
* Category is mandatory.
* Product names do not need to be globally unique.
* Direct `stockQuantity` attribute on Product.

### ProductImage Module — DONE
* Independent table `product_images` with relationship `ProductImage -> Product`.
* Supported formats: JPEG, PNG, WEBP (Max file size: 5 MB).
* Business rules:
  * First uploaded image becomes `mainImage = true`.
  * Subsequent images receive incremental `displayOrder`.
  * Main image can be reassigned via dedicated endpoint.
  * Deleting the main image promotes the next available image as main.
  * Images survive `mvn clean` (stored on disk).
* Endpoints:
  * `POST   /api/admin/products/{productId}/images`
  * `GET    /api/admin/products/{productId}/images`
  * `PUT    /api/admin/products/{productId}/images/{imageId}/main`
  * `DELETE /api/admin/products/{productId}/images/{imageId}`
  * `GET    /api/public/images/products/{productId}/{fileName}` (public image access)

### Simple Stock Management — DONE
* No separate `Stock`, `StockMovement`, or `ProductVariant` entities in MVP.
* Stock is tracked directly via `Product.stockQuantity` (`stockQuantity >= 0`).
* Creation: null/omitted `stockQuantity` defaults to 0.
* Update: null/omitted `stockQuantity` preserves existing stock; provided value updates it.

---

## 4. Order & OrderItem Module — DONE

Order management is fully implemented and validated.

### Architecture
```text
Order
├── customer information (Guest checkout)
├── status (PENDING, CONFIRMED, CANCELLED)
├── totalAmount (BigDecimal)
├── timestamps (createdAt, updatedAt)
└── OrderItem[]
        └── Product reference (snapshot of productName, unitPrice, quantity, lineTotal)
```

### PostgreSQL Schema & Mapping
* Table `orders`: `id`, `customer_name`, `customer_phone`, `customer_email`, `delivery_address`, `notes`, `status`, `total_amount`, `created_at`, `updated_at`.
* Table `order_items`: `id`, `order_id`, `product_id`, `product_name`, `unit_price`, `quantity`, `line_total`.
* Foreign keys:
  * `order_items.order_id` $\rightarrow$ `orders.id`
  * `order_items.product_id` $\rightarrow$ `products.id`

### Commercial Snapshots & Price Calculation
* The frontend sends only: `productId`, `quantity`, customer information.
* The frontend does NOT control: `unitPrice`, `productName`, `lineTotal`, `totalAmount`, `status`.
* `Product.price` is the single source of truth at order creation.
* `OrderItem` stores a commercial snapshot (`productName`, `unitPrice`). If the product is later modified or renamed, the historical order item remains unchanged.
* All price calculations use `BigDecimal`:
  * `lineTotal = unitPrice × quantity`
  * `totalAmount = sum(lineTotal)`

---

## 5. Order Lifecycle & Behavior

```text
              POST /api/public/orders
                        ↓
                  Order PENDING
           (Stock is NOT decremented)
                 /             \
 PUT .../confirm/               \ PUT .../cancel/
               ↓                 ↓
        Order CONFIRMED    Order CANCELLED
   (Stock decremented      (Stock unchanged,
    under pessimistic       order cancelled)
         lock)
```

### Real Implemented Behavior:

1. **Order Creation (`POST /api/public/orders`)**:
   * Creates an order with status `PENDING`.
   * **Stock is untouched**: creating a pending order does not reserve or decrement physical stock.

2. **Order Confirmation (`PUT /api/admin/orders/{id}/confirm`)**:
   * Order must exist and be in `PENDING` status.
   * Products are sorted by ID and locked via `findByIdForUpdate` (`LockModeType.PESSIMISTIC_WRITE`) to prevent concurrent race conditions.
   * Validates available stock for every line item:
     * If all items have sufficient stock: decrements `Product.stockQuantity` for each item and updates status to `CONFIRMED`.
     * If any item has insufficient stock: throws `BusinessException`, rolls back transaction, leaves order in `PENDING`, and touches no stock.
   * Reconfirmation of an already `CONFIRMED` order is rejected with `BusinessException`.

3. **Order Cancellation (`PUT /api/admin/orders/{id}/cancel`)**:
   * **Existence validation**: `orderRepository.findById(id)` $\rightarrow$ throws `ResourceNotFoundException("Order", "id", id)` (HTTP 404) if not found.
   * **Allowed transition (`PENDING` $\rightarrow$ `CANCELLED`)**:
     * Transition is executed: `order.setStatus(OrderStatus.CANCELLED)`.
     * Updated order is persisted: `orderRepository.save(order)`.
     * **Stock impact: None**. Because pending orders never decremented stock at creation time, no stock replenishment is required. Product stock remains intact.
   * **Disallowed transitions (HTTP 400 Bad Request via `BusinessException`)**:
     * `CONFIRMED` $\rightarrow$ `CANCELLED`: Strictly rejected (`"Cannot cancel a confirmed order"`). Confirmed orders have already decremented stock; automated cancellation/restocking/refunding is excluded from the MVP.
     * `CANCELLED` $\rightarrow$ `CANCELLED`: Rejected (`"Order is already cancelled"`).
     * Any other non-`PENDING` status: Rejected (`"Only PENDING orders can be cancelled"`).
   * **Data immutability**: Cancellation never deletes records. Order items, guest contact details, price snapshots, and totals are preserved for audit and accounting purposes. There is intentionally no `DELETE /api/admin/orders/{id}` endpoint.

---

## 6. Image Storage & Public Access

* **Images are NOT stored as PostgreSQL BLOB / `bytea` / `OID`**:
  * PostgreSQL never stores binary file bytes or Base64 strings.
  * Eliminates database bloat and preserves high backup/restore performance.
* **Physical file storage**:
  * Binary files are stored directly on the filesystem via `LocalFileStorageService` under:
    `uploads/products/{productId}/{fileName}`
  * Storage path is outside the Maven `target/` build directory, surviving `mvn clean`.
  * Automatic rollback: if database metadata insertion fails, the written file is automatically deleted.
* **PostgreSQL metadata**:
  * PostgreSQL stores only relational metadata in `product_images`:
    `id`, `product_id`, `file_name`, `file_path`, `main_image`, `display_order`, `created_at`.
* **Public image retrieval URL**:
  * Used by frontends and public consumers to display images:
    `GET /api/public/images/products/{productId}/{fileName}`
  * Served by `ProductImageController` returning the file resource with appropriate MIME content-type headers (`image/jpeg`, `image/png`, `image/webp`).

---

## 7. Manual Validation & Automated Test Status

### Manual Postman Validation — VALIDATED
* Tested scenario:
  * Product ID = 2 (*Portefeuille Homme Noir*), Unit price = 49.900 DT, Quantity = 2.
  * Order creation (`POST /api/public/orders`) $\rightarrow$ status = `PENDING`, `lineTotal = 99.800`, `totalAmount = 99.800 DT`. Stock was unchanged.
  * Admin confirmation (`PUT /api/admin/orders/{id}/confirm`) $\rightarrow$ status = `CONFIRMED`, `stockQuantity` decremented by 2.

### Automated Tests — 149 PASSING
```text
Tests run: 149, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```
* 106 foundation, category, product, image, and storage tests.
* 43 order and order-item integration tests (order creation, price calculation, snapshots, multiple products, stock validation, pessimistic locking, confirmation, rollback on insufficient stock, cancellation rules).

---

## 8. Features Excluded From Current MVP

The following items are explicitly excluded from the current MVP:
* `ProductVariant` (size, color SKU variants).
* Customer domain (Customer account, customer authentication, customer registration).
* Separate Stock domain (multi-warehouse, stock reservation before checkout).
* Online payment gateway (Stripe, PayPal, credit cards).
* Advanced delivery and shipping tracking.
* Invoicing, coupons, promotions, returns, and refunds.

---

## 9. Completed Frontend Architectures

Both frontends have been initialized and aligned with the architectural reference (clean modular structure, zoneless change detection, PrimeNG 21, Tailwind v4):

### `front-end-admin` — DONE (Architecture & Shells)
* Standalone components, Zoneless (`provideZonelessChangeDetection`), Signals.
* Clean folder organization: `core/`, `layout/`, `shared/`, `features/`.
* Strict component separation: every component has dedicated `.ts`, `.html`, and `.scss` files (0 inline templates/styles).
* Initial shells created: `auth/login`, `dashboard`, `categories`, `products`, `orders`.
* Build verified: `dist/sakai-ng` compiled cleanly with 0 errors and 0 warnings.

### `Category Front Admin` — DONE
* **Feature Architecture**: `src/app/features/categories/` (`models/`, `services/`, `pages/category-list/`, `categories.routes.ts`).
* **Table Category**: `p-table` PrimeNG responsive avec pagination, tri, et colonnes (Nom, Slug, Description, Statut, Date de création, Actions).
* **Create & Edit Dialog**: Formulaire réactif unifié dans `p-dialog` (`name` requis 2-100 car., `description` optionnelle, `active` bascule via `p-toggleswitch`).
* **Slug automatique**: Conforme au backend, généré côté serveur sans saisie manuelle.
* **Suppression sécurisée**: Dialogue de confirmation PrimeNG (`ConfirmationService` / `p-confirmDialog`).
* **Recherche & Filtrage**: Recherche globale instantanée sur le nom et le slug.
* **Statut**: Affichage par badge PrimeNG `p-tag` (`Actif` / `Inactif`).
* **Intégration API**: `CategoryService` étendant `BaseApiService` avec contrat `ApiResponse<T>` et gestion des erreurs/toasts globale.
* **Vérifications**: Build Angular 21 sans erreur, tests manuels complets validés contre l'API REST.

### `Product Front Admin` — DONE
* **Feature Architecture**: `src/app/features/products/` (`models/`, `services/`, `pages/product-list/`, `products.routes.ts`).
* **Table Product**: `p-table` PrimeNG responsive avec pagination (10, 25, 50), tri sur toutes les colonnes clés (Nom, Slug, Catégorie, Prix, Stock, Statut, Date de création) et actions (Modifier, Images, Supprimer).
* **Create & Edit Dialog**: Formulaire réactif unifié dans `p-dialog` (`name` requis 2-150 car., `categoryId` requis via `p-select` alimenté par `CategoryService.getAll()`, `price` requis >= 0 via `p-inputnumber` en DT, `stockQuantity` requis >= 0 via `p-inputnumber`, `description` optionnelle via `p-textarea`, `active` bascule via `p-toggleswitch`).
* **Gestion du Stock**: Affichage par badge dynamique (`p-tag` success si > 10, warn si 1-10, danger "Rupture" si 0).
* **Formatage du Prix**: Affichage en Dinars Tunisiens avec 3 décimales (`1.3-3 DT`).
* **Slug automatique**: Conforme au backend, affiché en badge monospacé lecture seule.
* **Suppression sécurisée**: Dialogue de confirmation PrimeNG (`ConfirmationService` / `p-confirmDialog`).
* **Recherche & Filtrage**: Recherche globale instantanée sur le nom, le slug, la catégorie et la description.
* **Statut**: Affichage par badge PrimeNG `p-tag` (`Actif` / `Inactif`).
* **Intégration API**: `ProductService` étendant `BaseApiService` avec contrat `ApiResponse<T>` et gestion des erreurs/toasts globale.
* **Design System**: Strictement conforme à `DESIGN_SYSTEM.md` et à la charte Aubergine/Gold, 0 couleur hardcodée.
* **Vérifications**: Build Angular 21 sans erreur (`BUILD SUCCESS`).

### `ProductImage Front Admin` — DONE
* **Intégration directe dans la feature Product** : Aucune entrée superflue dans la sidebar ; accessible via l'action "Images" (`pi pi-images`) de chaque produit dans `ProductList`.
* **Architecture modulaire & isolée** : Composant dédié `ProductImagesComponent` dans `src/app/features/products/components/product-images/` (`.ts`, `.html`, `.scss` séparés, 0 template/style inline).
* **Modèle conforme** : `ProductImage` aligné fidèlement sur le `ProductImageDto` du backend (`id`, `productId`, `fileName`, `url`, `mainImage`, `displayOrder`, `createdAt`).
* **Service dédié** : `ProductImageService` étendant `BaseApiService` avec résolution dynamique de l'URL publique des images.
* **Téléversement multiple** : Composant `p-fileupload` PrimeNG (`multiple="true"`, `accept="image/jpeg,image/png,image/webp"`, limite 5 Mo) avec envoi séquentiel `multipart/form-data` garantissant l'ordre et l'affectation automatique de la première image comme principale.
* **Galerie responsive & dynamique** : Grille adaptative (`grid-cols-1 sm:grid-cols-2 md:grid-cols-3`) avec prévisualisation, badge `#Ordre`, et mise en valeur distinctive de l'image principale (bordure or et badge `p-tag` "Principale").
* **Gestion d'image principale** : Bouton d'action "Définir comme principale" (`PUT /api/admin/products/{productId}/images/{imageId}/main`) avec unicité garantie par le backend et notification toast.
* **Réorganisation de l'ordre d'affichage** : Boutons "Monter" et "Descendre" pour chaque image (`PUT /api/admin/products/{productId}/images/{imageId}/move-up` et `move-down`) avec normalisation automatique séquentielle.
* **Suppression sécurisée** : Confirmation via `ConfirmationService` / `p-confirmDialog` (`DELETE /api/admin/products/{productId}/images/{imageId}`). Suppression physique immédiate sur disque, suppression en base PostgreSQL et réaffectation automatique d'une nouvelle image principale si l'ancienne principale a été supprimée.
* **Empty state soigné** : État vide élégant avec icône et message clair si le produit n'a aucune image.
* **Design System & Dark Mode** : Utilisation exclusive des tokens CSS (`--app-primary`, `--app-accent`, `--app-surface`, `--app-border`, etc.), compatible light et dark mode natif.
* **Vérifications** : 155 tests backend automatisés passants (`mvn test`), build frontend Angular 21 sans erreur (`npm run build`).

### `Order Front Admin` — DONE
* **Feature Architecture**: `src/app/features/orders/` (`models/`, `services/`, `pages/order-list/`, `components/order-details/`, `orders.routes.ts`).
* **Intégration Sidebar**: Entrée active "Commandes" (`pi pi-fw pi-shopping-cart`) sous la section "Ventes".
* **Table des Commandes**: `p-table` PrimeNG responsive avec tri (N° commande, client, date, total, statut), pagination (10, 25, 50), recherche globale (`id`, `customerName`, `customerPhone`, `customerEmail`, `deliveryAddress`) et filtre dynamique par statut (Tous, En attente, Confirmée, Annulée).
* **Détail Commande (`p-dialog`)**: Modal responsive `OrderDetailsComponent` affichant :
  * Référence `#id`, date et badge statut coloré (`p-tag`).
  * Informations client et livraison complètes (`customerName`, `customerPhone`, `customerEmail`, `deliveryAddress`, `notes`).
  * Tableau détaillé des articles commandés avec conservation intégrale du snapshot commercial (`productName`, `unitPrice`, `quantity`, `lineTotal`).
  * Total officiel de la commande formaté en Dinars Tunisiens (`xx.xxx DT`).
* **Cycle de Vie & Transitions**:
  * Transition `PENDING -> CONFIRMED` via action "Confirmer" avec dialogue de confirmation (`ConfirmationService`) appelant `PUT /api/admin/orders/{id}/confirm` (décrémentation transactionnelle du stock côté backend sous verrou pessimiste).
  * Transition `PENDING -> CANCELLED` via action "Annuler" avec dialogue de confirmation (`ConfirmationService`) appelant `PUT /api/admin/orders/{id}/cancel` (stock intact).
  * Statuts terminaux `CONFIRMED` et `CANCELLED` protégés contre toute transition invalide.
* **Intégrité de l'Historique**: Aucune action de suppression (pas de `DELETE`), conservation totale des données d'audit.
* **Design System & Dark Mode**: Strictement conforme à `DESIGN_SYSTEM.md` et à la charte Aubergine/Gold, 0 couleur hardcodée, support dark mode natif.
* **Vérifications**: Tests end-to-end validés contre l'API backend en direct (PostgreSQL), `npm run build` réussi avec 0 erreur.

### `front-end-client` — DONE (Architecture & Shells)
* Standalone components, Zoneless (`provideZonelessChangeDetection`), Signals.
* Clean folder organization: `core/`, `layout/`, `shared/`, `features/`.
* Strict component separation: every component has dedicated `.ts`, `.html`, and `.scss` files (0 inline templates/styles).
* Initial shells created: `catalog/product-list`, `catalog/product-detail`, `cart`, `checkout`.
* Build verified: `dist/sakai-ng` compiled cleanly with 0 errors and 0 warnings.

### `Design System / Global Theme` — DONE
* **Source unique de vérité** : `src/styles/theme/_tokens.scss` dans `front-end-admin` et `front-end-client`.
* **Palette unifiée de marque** :
  * Primary : Aubergine (`#4C1D45`), Hover (`#632A59`), Soft (`#EADDE7`).
  * Accent : Or (`#C6A15B`), Soft (`#E8D7AE`).
  * Neutres : Background (`#FAF9F7`), Surface (`#FFFFFF`), Text Primary (`#211820`), Text Secondary (`#746B72`), Border (`#E8E1E6`).
  * Sémantiques : Success (`#22C55E`), Warning (`#F59E0B`), Danger (`#EF4444`), Info (`#3B82F6`).
* **Tokens partagés identiques** : `--app-primary`, `--app-accent`, `--app-background`, `--app-surface`, `--app-text`, `--app-border`, etc.
* **Intégration PrimeNG 21 à la source** : Preset personnalisé `AppThemePreset` (`theme.preset.ts` étendant `Aura`) configuré dans `app.config.ts` sans hacks `::ng-deep`.
* **Intégration Sakai Admin** : Sidebar (fond surface, élément actif en aubergine avec barre d'accent or discrète), topbar, header de table aubergine, micro-polish sans couleurs hardcodées.
* **Intégration Client** : Header sticky, footer de marque, barre de progression gradient aubergine/or, micro-polish du storefront sans le transformer en dashboard Sakai.
* **Thème Light / Dark complet** : Mode sombre warm aubergine (`#141113`, surface `#1E191D`, texte `#F5F3F5`) préservant l'identité de marque.
* **Category Admin** : Entièrement conforme au Design System (tableaux, dialogues, boutons, tags, toggles).
* **Builds** : `front-end-admin` (BUILD SUCCESS), `front-end-client` (BUILD SUCCESS).
* **Documentation** : `DESIGN_SYSTEM.md` créé à la racine comme contrat UI/UX.

### `Admin Authentication` (Backend + Front Admin) — DONE
* **Backend (com.ecommerce.auth & com.ecommerce.security)**:
  * Entité `AdminUser` (PostgreSQL `admin_users`) avec champs `id`, `email` (unique, insensible à la casse), `password` (BCrypt), `active`, `createdAt`, `updatedAt`.
  * Initialisation automatique (`AdminUserInitializer` `CommandLineRunner`) : création de l'administrateur initial au démarrage depuis `application.properties` (`app.admin.initial-email`, `app.admin.initial-password`).
  * Service JWT (`JwtService`) : génération de tokens HMAC signés, validation cryptographique, extraction du subject, vérification d'expiration.
  * `AdminUserDetailsService` implémentant `UserDetailsService` de Spring Security avec autorité `ROLE_ADMIN`.
  * Filtre HTTP d'authentification (`JwtAuthenticationFilter`) positionné avant `UsernamePasswordAuthenticationFilter` pour valider le header `Authorization: Bearer <token>`.
  * Configuration de sécurité (`SecurityConfig`) :
    * Sessions stateless (`SessionCreationPolicy.STATELESS`).
    * `BCryptPasswordEncoder` bean.
    * Protection stricte des routes : `/api/admin/**` restreint à `ROLE_ADMIN`.
    * Endpoints publics : `/api/auth/**` et `/api/public/**` (notamment `/api/public/images/**` et `/api/public/orders/**`) libres d'accès.
    * Gestionnaires personnalisés `authenticationEntryPoint` (401) et `accessDeniedHandler` (403) produisant des réponses JSON normalisées `ApiError`.
  * Endpoints REST :
    * `POST /api/auth/login` (validation `LoginRequest`, retour `ApiResponse<LoginResponse>` avec token JWT, type Bearer, expiration, id, email).
    * `GET  /api/auth/me` (profil de l'administrateur connecté).
  * 170 tests automatisés réussis (`mvn test` sans régression sur Category, Product, ProductImage, Order, et tests dédiés `SecurityIntegrationTest`, `JwtServiceTest`, `AdminUserDetailsServiceTest`, `AuthServiceTest`, `AuthControllerTest`).
* **Frontend Admin (`front-end-admin`)**:
  * Modèles TypeScript : `LoginRequest`, `LoginResponse`, `AdminUser`.
  * `AuthService` réactif : gestion de l'état via Signals Angular (`token`, `currentUser`, `isAuthenticated`), persistance du token dans `localStorage`, méthodes `login` et `logout`.
  * `AuthGuard` : protection des routes enfants sous `AppLayoutComponent`, redirection automatique vers `/login` avec paramètre `returnUrl`.
  * `authInterceptor` : injection transparente du header `Authorization: Bearer <token>` sur les requêtes sortantes.
  * `errorInterceptor` : interception globale des erreurs 401 avec déconnexion et redirection vers `/login` (protection contre les boucles de redirection).
  * Page de connexion `/login` :
    * Composant standalone isolé (hors layout Sakai, pas de sidebar ni de topbar visibles).
    * Formulaire réactif (`FormGroup`, `Validators.required`, `Validators.email`).
    * Masquage/affichage interactif du mot de passe (icônes `pi-eye` / `pi-eye-slash`).
    * Alerte d'erreur sémantique en cas d'identifiants invalides.
    * Bouton de soumission avec indicateur de chargement (`p-button` avec état loading).
    * Charte graphique Aubergine / Gold conforme à `DESIGN_SYSTEM.md` (variables CSS `--app-primary`, `--app-accent`, `--app-surface`, `--app-border`, etc.).
    * Séparation stricte des fichiers (`.ts`, `.html`, `.scss`, 0 style/template inline).
  * Topbar : bouton de déconnexion (`pi-sign-out`) avec infobulle et action `logout()`.
  * Compilation : `npm run build` réussi avec 0 erreur et 0 warning (budget SCSS respecté).

### `Public Catalog API & Boutique Front Client` — DONE
* **Backend (com.ecommerce.category & com.ecommerce.product)** :
  * **Endpoints publics Read-Only** ouverts sans authentification JWT (`SecurityConfig` `.permitAll()`) :
    * `GET /api/public/categories` : liste des catégories actives (`active = true`), triées par nom (`PublicCategoryController`).
    * `GET /api/public/products` : catalogue des produits actifs (`active = true` et `category.active = true`) avec paramètre optionnel de filtrage `categoryId` (`PublicProductController`).
    * `GET /api/public/products/slug/{slug}` : consultation publique d'un produit actif par son slug avec son image principale.
  * **Filtrage de visibilité strict** :
    * Tout produit avec `active = false` est exclu du catalogue public côté backend (`findByActiveTrueAndCategoryActiveTrueOrderByCreatedAtDesc`).
    * Tout produit rattaché à une catégorie inactive (`category.active = false`) est automatiquement masqué du catalogue public.
    * L'espace Admin conserve la visibilité intégrale de tous les éléments (actifs ou inactifs) pour la gestion.
  * **Stratégie DTO & Image Principale (Zéro N+1)** :
    * DTO dédié au catalogue public : `ProductCatalogDto` incluant `id`, `name`, `slug`, `description`, `price`, `stockQuantity`, `active`, `categoryId`, `categoryName`, `categorySlug`, `createdAt` et **`mainImageUrl`**.
    * `mainImageUrl` résout l'URL publique `/api/public/images/products/{productId}/{fileName}` correspondant à `mainImage = true`.
    * Absence N+1 garantie : 1 requête SQL pour les produits actifs, 1 requête SQL groupée pour les images principales via `findByMainImageTrueAndProductIdIn(productIds)`. Assemblage en mémoire $O(N)$. Aucune requête HTTP ou SQL unitaire par produit.
  * **Sécurité & Intégrité** :
    * Toute tentative d'écriture publique (`POST /api/public/products`, `PUT`, `DELETE`) est strictement interdite (405 Method Not Allowed ou 404).
    * Aucune régression sur les endpoints protégés Admin (`ROLE_ADMIN` maintenu).
    * 176 tests automatisés réussis (`mvn test` incluant `PublicCatalogIntegrationTest`).
* **Frontend Client (`front-end-client`)** :
  * **Architecture Feature** : `src/app/features/shop/` (`models/`, `services/`, `components/product-card/`, `shop.component.*`).
  * **Modèles & Service** :
    * `CatalogProduct` et `Category` reflétant les contrats DTO publics.
    * `CatalogService` étendant `BaseApiService`, consommant uniquement `/api/public/**` (aucun JWT requis, URL dynamique via `API_BASE_URL`).
    * Helper `getImageUrl()` pour la résolution propre des URLs relatives ou absolues des images.
  * **Composant autonome `ProductCardComponent`** :
    * Rendu soigné adapté à la maroquinerie haut de gamme (portefeuilles, sacs, accessoires).
    * Image principale avec fallback gracieux vers un placeholder stylisé en cas d'absence d'image ou d'erreur de chargement (pas d'image cassée).
    * Badge de catégorie en typographie or sobre (`--app-accent`).
    * Titre produit avec tooltip en cas de troncature.
    * Formatage du prix en Dinars Tunisiens avec 3 décimales (`xx.xxx DT`).
    * Badge de disponibilité sémantique : `p-tag` vert "Disponible" si stock > 0, rouge "Rupture de stock" si stock = 0.
    * Bouton d'action "Voir le produit" (`p-button` outlined) préparé vers `/product/{slug}`.
    * Exclusion stricte des actions de panier conformément au périmètre de la feature.
  * **Page Boutique (`ShopComponent`)** :
    * En-tête de page épuré : "Boutique" / "Découvrez notre collection raffinée de maroquinerie et d'accessoires d'exception".
    * Barre de filtres par catégorie : pills interactives ("Tous" avec compteur total, plus chaque catégorie active).
    * Champ de recherche instantanée par nom ou description avec bouton d'effacement rapide.
    * Compteur dynamique d'articles trouvés avec bouton de réinitialisation des filtres.
    * Grille adaptative responsive (1 col mobile, 2 cols tablette, 3 cols desktop intermédiaire, 4 cols large desktop).
    * États vides propres : message dédié lorsque le catalogue est vide ou lorsqu'une recherche ne renvoie aucun résultat.
    * Intégration de l'infrastructure globale : `LoaderStore` et intercepteur HTTP, toasts d'erreur PrimeNG via `ToastService`.
    * Design System Aubergine / Gold respecté à 100%, 0 couleur hardcodée, support natif du mode sombre.
  * **Compilations & Tests** :
    * `npm run build` dans `front-end-client` : **BUILD SUCCESS**, 0 erreur, 0 warning (budgets SCSS respectés).
    * `npm run build` dans `front-end-admin` : **BUILD SUCCESS**, 0 régression.

### `Client UI Shell / Premium Layout` — DONE
* **Transformation esthétique haut de gamme** : Shell réaligné sur les codes de la maroquinerie de luxe (sacs, portefeuilles, accessoires).
* **Wordmark typographique de marque** : Identité `E · SHOP` / `MAROQUINERIE & ACCESSOIRES` avec séparateur d'accent or (`--app-accent`), typographie Lato et suppression des icônes génériques en boîte carrée.
* **Header Desktop & Mobile** :
  * Header sticky fin avec transition fluide au scroll (`.header-scrolled`).
  * Navigation principale épurée (`Accueil`, `Boutique`, `Contact`).
  * États actifs subtils (texte aubergine `--app-primary` + trait de soulignement or 2px `--app-accent`).
  * États de survol élégants avec transitions douces.
  * Header mobile responsive : bouton hamburger à gauche, marque au centre, boutons d'action (thème clair/sombre, panier) à droite.
  * Tiroir mobile PrimeNG `p-drawer` avec en-tête éditorial et fermeture automatique immédiate lors du clic ou changement de route (`NavigationEnd`).
* **Conteneur Global Unifié (`.app-container`)** :
  * Largeur globale unique (`max-width: 1280px`) avec padding responsive (`1.25rem` mobile, `2rem` tablette, `2.5rem` desktop).
  * Harmonisation de l'alignement pour le header, la boutique et le footer, évitant les marges parasites imbriquées.
* **Refonte visuelle des ProductCards** :
  * Image dominante au format carré `1:1` sans distorsion (`object-fit: cover`), zoom subtil au survol.
  * Allègement visuel radical : suppression des gros badges colorés intrusifs ; discrète pastille sémantique uniquement en cas de rupture de stock.
  * Eyebrow de catégorie en or noble (`--app-accent`) et prix proéminent en aubergine (`--app-primary`).
  * Bouton "Découvrir la pièce" avec survol doux sans rupture chromatique.
* **Footer Client Premium** :
  * Grille à 3 colonnes : vision de la marque, liens de navigation réels (0 lien mort), et engagements de service concrets (livraison en Tunisie, commande invitée sans compte, authenticité).
  * Ligne de copyright sobre et discrète.
* **Design System & Dark Mode** :
  * Respect intégral des tokens (`--app-primary`, `--app-accent`, `--app-surface`, `--app-background`, etc.), 0 couleur hardcodée.
  * Support automatique et fluide du dark mode.
* **Compilations & Zéro Régression** :
  * `front-end-client` : **BUILD SUCCESS**, 0 erreur, 0 warning (budgets SCSS respectés).
  * Zéro modification apportée au backend Spring Boot (`ecommerce-api`).
  * Zéro modification apportée à l'administration (`front-end-admin`).

### `Product Detail Client` (Proposition A — Galerie Premium Classique) — DONE
* **Backend (`ecommerce-api`)** :
  * **Endpoint Product par slug** : Réutilisation de `GET /api/public/products/slug/{slug}` retournant `ApiResponse<ProductCatalogDto>`. Filtrage strict de visibilité (`active = true` et `category.active = true`) ; tout produit inactif renvoie 404 (`ResourceNotFoundException`).
  * **Nouvel endpoint public d'images** : `GET /api/public/products/{productId}/images` (`PublicProductController`), read-only, sans JWT requis. Renvoie 404 si le produit est inactif ou n'existe pas.
  * **Sécurité stricte** : Aucune opération d'écriture publique autorisée (`POST`, `PUT`, `DELETE` interdits).
  * **DTO Image Public** : `ProductImagePublicDto` contenant strictement `{ id, url, mainImage, displayOrder }`, sans exposer de chemins internes ni de données techniques.
  * **Ordre & Performance (Zéro N+1)** : Images triées par `displayOrder ASC, id ASC`. Au chargement, exactement **2 appels API métier** (`GET /api/public/products/slug/{slug}` puis `GET /api/public/products/{productId}/images`).
  * **Tests automatisés** : 185 tests réussis (`mvn clean test`), incluant la validation des produits inactifs, produits sans images, ordre des images, identification de `mainImage`, et protection des endpoints publics.
* **Frontend Client (`front-end-client`)** :
  * **Route** : `/products/:slug` (avec redirection rétrocompatible `/product/:slug` $\rightarrow$ `/products/:slug`).
  * **ProductCard** : Mise à jour du lien de navigation vers `/products/:slug` avec **zéro modification de design** (dimensions, couleurs, typographie et hover 100% inchangés).
  * **Galerie Proposition A (`ProductGalleryComponent`)** :
    * Miniatures verticales à gauche de la grande image sur Desktop.
    * Grande image dominante au centre respectant son ratio sans déformation (`object-fit: cover`).
    * Image sélectionnée initialement : `mainImage = true` (fallback : première image selon `displayOrder`, fallback si aucune image : placeholder Maison M luxe).
    * Changement d'image instantané au clic sur miniature sans aucun appel HTTP supplémentaire.
    * Bordure Gold subtile (`2px solid var(--app-accent)`) sur la miniature active.
    * Sur mobile : disposition verticale fluide (grande image en haut, miniatures horizontales avec scroll local).
  * **Informations Produit** :
    * Catégorie en micro-capitales Gold discrètes (`--app-accent`).
    * Nom du produit en typographie de marque hiérarchisée.
    * Prix formaté en Dinars Tunisiens avec 3 décimales (`49,900 DT`).
    * Indicateur sémantique de stock : pastille verte "Disponible" si stock > 0, pastille rouge "Rupture de stock" si stock = 0 (quantité numérique masquée).
    * Séparateur sobre (`--app-border`).
    * Description aérée et lisible.
    * **Exclusion stricte du Panier** : Aucun faux bouton "Ajouter au panier", aucun CartService ni sélecteur de quantité implémenté.
    * Gestion d'erreur élégante : état vide Maison M avec bouton retour boutique si le produit est inexistant ou inactif (pas de page cassée, pas de `alert()`).
  * **Design System** : Utilisation exclusive des CSS custom properties (`--app-primary`, `--app-accent`, `--app-surface`, `--app-border`, etc.), 0 couleur hardcodée, support natif du mode sombre.
  * **Build Angular 21** : `npm run build` réussi avec **0 erreur et 0 warning** (budgets SCSS respectés).

### `Cart Client / Panier Client` (front-end-client) — DONE
* **Architecture Feature** : `src/app/features/cart/` (`models/cart-item.model.ts`, `services/cart.service.ts`, `cart.component.ts`, `cart.component.html`, `cart.component.scss`, `cart.routes.ts`).
* **Source unique de vérité (Angular Signals)** :
  * `items = signal<CartItem[]>([])`
  * `totalItems = computed(() => ...)` (somme des quantités)
  * `subtotal = computed(() => ...)` (somme des montants de ligne)
  * `formattedSubtotal = computed(() => ...)` (`xx,xxx DT`)
  * `isEmpty = computed(() => items().length === 0)`
* **Persistance Robuste `localStorage`** :
  * Clé de stockage namespacée : `maison_m_cart`.
  * Chargement initial sécurisé avec validation et tolérance aux pannes (récupération silencieuse sans crash si JSON corrompu ou format invalide).
  * Synchronisation automatique à chaque modification d'état via `effect()`.
* **Modèle `CartItem` (Données UX non autoritaires)** :
  * Champs : `productId`, `slug`, `name`, `price`, `imageUrl`, `quantity`, `stockQuantity`, `categoryName`.
  * **Règle métier fondamentale** : Ces données sont uniquement destinées à l'expérience utilisateur et à l'affichage indicatif. Le panier ne fait autorité ni sur le prix réel, ni sur le stock disponible, ni sur le montant total définitif. Le backend Spring Boot recalculera tout souverainement lors de la commande.
* **Règle de gestion des stocks (Zéro réservation)** :
  * L'ajout au panier ou le séjour dans le panier ne réserve **JAMAIS** et ne décrémente **JAMAIS** le stock dans PostgreSQL.
  * Dans l'interface, la quantité sélectionnable est bornée par le `stockQuantity` connu du produit au moment de l'ajout.
  * Notification Toast PrimeNG "Quantité maximale disponible atteinte" si l'utilisateur tente de dépasser le stock connu.
  * Sur la fiche produit : bouton "Ajouter au panier" désactivé avec mention "Rupture de stock" si `stockQuantity <= 0`.
* **Badge Panier Réactif** :
  * Présent sur le bouton panier du Header Desktop et dans le Drawer mobile de navigation.
  * Affiche la somme des quantités (`totalItems()`).
  * Masqué automatiquement lorsque le panier est vide (`totalItems() === 0`).
* **Page Panier Épurée (`CartComponent`)** :
  * En-tête éditorial Maison M : "MON PANIER" / "Votre sélection Maison M".
  * État vide premium : composant `app-empty-state` avec icône sac, message d'invitation et bouton CTA "Découvrir la collection" redirigeant vers `/shop`.
  * Liste des articles : visuel produit avec fallback d'image, nom avec lien vers fiche produit, prix unitaire, sélecteur de quantité stepper (`[-]` désactivé à 1, `[+]` désactivé au stock max), total de ligne dynamique, et bouton discret de suppression ("Supprimer").
  * Actions secondaires : lien "Continuer mes achats" et bouton "Vider le panier" sécurisé par un dialogue de confirmation PrimeNG (`ConfirmationService`).
  * Carte de récapitulatif latérale (sticky sur desktop) : décompte des articles, sous-total mis en valeur en aubergine, bouton d'engagement "Passer la commande" orientant vers `/checkout`, mention explicite "Prix indicatif avant validation de la commande", et réassurance (sans création de compte, livraison sur toute la Tunisie).
* **Responsive Mobile (400px - 1280px)** :
  * Grille 2 colonnes compacte sur mobile sans débordement horizontal (`scrollWidth <= clientWidth`).
  * Drawer mobile synchronisé avec fermeture propre et navigation fluide.
* **Vérifications & Build** :
  * Tests automatisés end-to-end validés via Chrome/Edge CDP : ajout au panier, incrémentation badge, stepper, dialogue vider le panier, état vide, résilience corruption JSON, contrôle 400px sans overflow.
  * `npm run build` dans `front-end-client` : **BUILD SUCCESS**, 0 erreur, 0 warning (budgets SCSS respectés).
  * Zéro modification apportée au backend Spring Boot (`ecommerce-api`).
  * Zéro modification apportée à l'administration (`front-end-admin`).

### `Checkout Client / Création de Commande` (front-end-client) — DONE
* **Architecture Feature** : `src/app/features/checkout/` (`models/checkout.model.ts`, `services/checkout.service.ts`, `checkout.component.ts`, `checkout.component.html`, `checkout.component.scss`, `checkout.routes.ts`).
* **Règle Métier Principale (Commande PENDING)** :
  * Le Checkout crée une commande avec le statut **`PENDING`** via `POST /api/public/orders`.
  * **Le stock n'est PAS décrémenté** lors de la création de commande. Le stock en base PostgreSQL reste strictement intact (vérifié par tests E2E : stock initial 9 reste 9).
  * La décrémentation du stock aura lieu ultérieurement lors de la confirmation par l'administrateur (`PUT /api/admin/orders/{id}/confirm`).
* **Backend = Seule Autorité Métier** :
  * Le frontend n'envoie que les informations nécessaires : coordonnées client (`customerName`, `customerPhone`, `customerEmail`, `deliveryAddress`, `notes`) et tableau des articles (`productId`, `quantity`).
  * Le backend relit les produits dans PostgreSQL, vérifie leur existence, leur statut actif et leur disponibilité en stock.
  * Le backend calcule de manière souveraine `unitPrice`, `lineTotal` et `totalAmount` en `BigDecimal`. Les montants frontend sont purement indicatifs.
  * En cas de stock insuffisant, le backend rejette la commande avec `BusinessException` (HTTP 400), la transaction est annulée, le stock reste intact, le panier du client est préservé, et une notification Toast d'erreur explicite s'affiche.
* **Flux de Commande & Gestion des États (3 États)** :
  1. **Panier vide** : Si `cartService.isEmpty()`, affichage d'un état vide dédié avec CTA de redirection vers `/shop` et formulaire masqué.
  2. **Formulaire actif & Récapitulatif** : Formulaire réactif avec validation en temps réel (Prénom, Nom, Téléphone, Gouvernorat parmi les 24 gouvernorats tunisiens, Adresse min 5 caractères, Email et Code postal optionnels avec validation de format, Instructions spécifiques). Récapitulatif de commande avec sous-total indicatif, mention livraison gratuite, rappel "Prix indicatif avant validation" et points de réassurance (règlement en espèces à la livraison, commande directe sans création de compte, livraison suivie).
  3. **Succès & Reçu de confirmation** : Affichage d'un écran de confirmation premium avec référence normalisée (`CMD-2026-XXXX`), badge de statut `EN ATTENTE`, coordonnées saisies, liste détaillée des articles et montant total validé par le backend, complété par un bouton "Retour à la boutique".
* **Sécurité & Protection Double-Clic** :
  * Bouton de soumission protégé par le signal `isSubmitting` : désactivé dès le clic avec indicateur spinner PrimeNG (`pi-spin pi-spinner`) et label "Enregistrement...".
  * Vidage du panier (`cartService.clearCart()`) exécuté **strictement après confirmation HTTP 201** du backend. En cas d'erreur réseau ou métier, le panier reste intégralement intact dans `localStorage`.
* **Design System & Responsive** :
  * Conforme à 100% à la charte Maison M (tokens `--app-primary`, `--app-accent`, `--app-surface`, `--app-border`, etc.), 0 couleur hardcodée, support natif du mode sombre.
  * Responsive vérifié à 400px sans débordement horizontal (`scrollWidth <= clientWidth`).
* **Vérifications & Tests** :
  * 43 tests backend Order passants (`mvn test -Dtest=*Order*`).
  * `npm run build` dans `front-end-client` : **BUILD SUCCESS**, 0 erreur, 0 warning (budgets SCSS respectés).
  * Suite de 7 tests end-to-end automatisés réussis via CDP (état vide, affichage formulaire, validation erreurs, création de commande réussie, invariance du stock en DB, viewport mobile 400px, rejet pour stock insuffisant avec panier préservé).

### `Order Tracking Client / Suivi de Commande Client par Téléphone` — DONE
* **Architecture Backend (`ecommerce-api`)** :
  * Endpoint public read-only : `GET /api/public/orders/tracking?phone={phone}` dans `PublicOrderController` (accessible sans JWT).
  * Méthode repository : `findByCustomerPhoneNormalizedOrderByCreatedAtDesc(@Param("phone") String phone)` dans `OrderRepository`, tolérante aux espaces de saisie grâce à `REPLACE(o.customerPhone, ' ', '')`.
  * DTO public dédié et confidentiel : `OrderTrackingDto` et `OrderItemTrackingDto`.
    * Données exposées : `id`, `reference` (`CMD-{year}-{id}`), `status`, `totalAmount`, `createdAt`, `items: [{ id, productId, productName, unitPrice, quantity, lineTotal }]`.
    * **Confidentialité garantie** : Exclusion stricte de toute donnée personnelle ou sensible (`customerEmail`, `deliveryAddress`, `notes`, données internes).
  * **Prix historiques garantis** : Les montants proviennent strictement des snapshots `OrderItem.unitPrice`, `OrderItem.lineTotal` et `Order.totalAmount` (indépendants des éventuelles hausses futures de `Product.price`).
  * **Stock 100% intact** : Opération strictement read-only, aucun impact sur `stockQuantity`.
  * Tests automatisés backend : 49 tests passants (`mvn test -Dtest=*Order*`), dont `OrderTrackingIntegrationTest` validant 0 commande (`[]`), 1 commande, commandes multiples triées DESC, prix historiques et absence de données sensibles.
* **Architecture Frontend (`front-end-client`)** :
  * Feature dédiée : `src/app/features/order-tracking/` (`models/`, `services/`, `order-tracking.component.*`).
  * Route : `/order-tracking` enregistrée dans `app.routes.ts` avec le layout principal Maison M.
  * Accès discrets et secondaires :
    * Dans la page Panier (`CartComponent`) : lien subtil sous le récapitulatif *"Déjà commandé ? Suivre ma commande →"*.
    * Sur l'écran de confirmation Checkout (`CheckoutComponent`) : bouton d'action secondaire *"Suivre ma commande"*.
  * Formulaire réactif de recherche : champ téléphone avec validation (`Validators.required`, pattern), nettoyage automatique des espaces (`trim`), indicateur spinner de chargement et protection contre le double-clic.
  * Mapping centralisé des statuts réels du backend :
    * `PENDING` $\rightarrow$ *"En attente de confirmation"* (badge aubergine doux, icône horloge).
    * `CONFIRMED` $\rightarrow$ *"Commande confirmée"* (badge vert émeraude, icône validation).
    * `CANCELLED` $\rightarrow$ *"Commande annulée"* (badge rouge, icône annulation).
  * Affichage des résultats :
    * 0 commande : message clair *"Aucune commande trouvée pour ce numéro"* avec possibilité de modifier le numéro ou visiter la boutique.
    * 1 commande : carte unique avec accordéon de détails auto-déployé.
    * Commandes multiples : liste ordonnée de la plus récente à la plus ancienne (`MES COMMANDES [X]`) avec accordéon dépliable pour chaque commande.
  * Recherche successive fluide : mise à jour instantanée et remplacement propre des résultats précédents sans rechargement de page.
  * Responsive & Design System : testé et validé à 400px sans débordement horizontal (`scrollWidth <= clientWidth`), 100% compatible mode sombre.
  * Compilation : `npm run build` réussi avec 0 erreur et 0 warning (budgets SCSS respectés).

### `Gestion Stock Admin + Historique Stock Movement (Backend & Front Admin)` — DONE
* **Architecture Backend (`ecommerce-api`)** :
  * `Product.stockQuantity` reste la seule et unique autorité souveraine du niveau de stock actuel.
  * Entité immuable `StockMovement` (table `stock_movements`) servant de journal d'audit append-only : `id`, `product`, `type`, `quantityChange`, `stockBefore`, `stockAfter`, `order`, `orderReference`, `reason`, `createdAt`.
  * Types de mouvements `StockMovementType` :
    * `INITIAL` (+qty) : Créé automatiquement lors de la création d'un nouveau produit avec stock > 0 (`stockBefore = 0`, `stockAfter = stockQuantity`, `reason = "Stock initial"`). Non rétroactif sur les produits existants.
    * `IN` (+qty) : Réapprovisionnement admin sous verrou pessimiste (`PESSIMISTIC_WRITE`), validation `quantity > 0`, motif optionnel ("Réception fournisseur" par défaut).
    * `OUT` (-qty) : Décrémentation automatique lors de la confirmation d'une commande par l'admin (`PUT /api/admin/orders/{id}/confirm`), sous verrou pessimiste avec traçabilité d'un mouvement `OUT` par article (`reason = "Confirmation commande CMD-XXXX"`, référence commande liée).
    * `ADJUSTMENT` (±qty) : Ajustement d'inventaire physique par l'admin (`newStock >= 0`, motif obligatoire, calcul souverain de la variation `quantityChange = newStock - stockBefore`).
  * Concurrence & Atomicité : Verrouillage pessimiste strict (`productRepository.findByIdForUpdate`) et `@Transactional` garantissant rollback total en cas d'erreur.
  * Isolation du stock produit :
    * `ProductService.update()` préserve le stock existant sans le modifier directement depuis le DTO.
    * `ProductService.delete()` refuse la suppression de tout produit disposant d'un historique de mouvements (`BusinessException`).
  * Endpoints REST sécurisés (`hasRole('ADMIN')`) :
    * `GET /api/admin/stock` : Liste complète des produits avec niveaux de stock et images principales.
    * `GET /api/admin/stock/{id}` : Détails de stock d'un produit spécifique.
    * `GET /api/admin/stock/{id}/movements` : Historique chronologique inversé (DESC) des mouvements d'un produit.
    * `POST /api/admin/stock/{id}/restock` : Réapprovisionnement atomique.
    * `POST /api/admin/stock/{id}/adjust` : Ajustement physique atomique.
  * Tests automatisés backend : 22 tests unitaires `StockServiceTest` & `AdminStockControllerTest` + 55 tests `ProductServiceTest` & `OrderServiceTest` passants avec 0 échec et 0 pollution de la base de données réelle (`ecommerce_db`).
* **Architecture Frontend Admin (`front-end-admin`)** :
  * **Option A appliquée** dans `ProductListComponent` : le champ `stockQuantity` du formulaire produit est désactivé en mode édition avec le message *"Le stock ne peut être modifié que via Gestion Stock."* et lien direct `[routerLink]="['/stock']"`.
  * Module Stock dédié : `src/app/features/stock/` (`models/`, `services/`, `pages/stock-list/`, `stock.routes.ts`).
  * Menu latéral : Entrée "Stock" (icône `pi pi-fw pi-database`) sous la section "Catalogue".
  * KPI Cards d'en-tête interactives : Total Références, En Stock (> 3), Stock Faible (≤ 3), En Rupture (0), filtrant dynamiquement la table au clic.
  * Table des stocks : tri par colonne, filtre par statut, recherche globale, seuil centralisé `LOW_STOCK_THRESHOLD = 3`, badges de statut PrimeNG (`Rupture` en rouge, `Stock faible` en orange, `En stock` en vert).
  * Modal de gestion "Gérer le Stock" :
    * En-tête avec carte récapitulative du produit et affichage grand format du stock physique.
    * Onglets d'action : **Réapprovisionner (+)** avec calcul prévisionnel et **Ajuster le stock (±)** avec calcul en temps réel de la variation (entrée/sortie) et motif obligatoire.
    * Tableau d'historique des mouvements en direct : Date/Heure, Type (badges de sévérité), Variation (signée en vert/rouge), Stock Avant, Stock Après, Motif et Réf. Commande.
  * Compilation : `npm run build` dans `front-end-admin` réussi à 100% avec 0 erreur (chunk `stock-list-component`).
  * Non-régression : `npm run build` dans `front-end-client` validé avec 0 erreur.

### `Module Notifications Admin (Maison M — Étape 1)` (Backend & Front Admin) — DONE
* **Architecture Backend (`ecommerce-api`)** :
  * **Entité persistante `Notification`** (table `notifications`) : `id`, `type`, `title`, `message`, `read` (colonne `is_read`, défaut `false`), relation `@ManyToOne(fetch = FetchType.LAZY) Order order`, `orderReference` (VARCHAR 50), et `createdAt` (`@CreationTimestamp`).
  * **Enum `NotificationType`** : `NEW_ORDER` uniquement pour cette première étape.
  * **DTO unique `NotificationDto`** : `id`, `type`, `title`, `message`, `read` (avec `@JsonProperty("read")`), `orderId`, `orderReference`, `createdAt`.
  * **Repository `NotificationRepository`** :
    * `findAllByOrderByCreatedAtDesc()` (historique complet du plus récent au plus ancien).
    * `countByReadFalse()` (compteur souverain de notifications non lues).
    * `@Modifying @Query("UPDATE Notification n SET n.read = true WHERE n.read = false") int markAllAsRead()`.
  * **Service `NotificationService`** :
    * `createNewOrderNotification(Order order)` : déclenché automatiquement lors de la création d'une nouvelle commande client. Stocke la référence réelle générée par le backend (`CMD-YYYY-XXXX`).
    * `findAll()`, `countUnread()`, `markAsRead(Long id)`, `markAllAsRead()`.
  * **Intégration transactionnelle Order** :
    * Appel inséré dans `OrderService.createOrder` immédiatement après `orderRepository.save(order)` sous la même transaction. Rollback atomique garanti en cas d'erreur de commande.
    * Zéro altération du workflow métier de Order : statut `PENDING` préservé, stock inchangé, Cart/Checkout inchangés.
  * **Endpoints REST Admin (`AdminNotificationController`)** sécurisés par `ROLE_ADMIN` :
    * `GET /api/admin/notifications` : historique chronologique descendant.
    * `GET /api/admin/notifications/unread-count` : compteur non lues.
    * `PUT /api/admin/notifications/{id}/read` : passage à `read = true` (la notification reste en base).
    * `PUT /api/admin/notifications/read-all` : passage de toutes les notifications à `read = true`.
  * **Exclusions strictes respectées** : Aucun service d'email, aucune configuration SMTP, pas de WebSocket, pas de SSE, pas de suppression automatique / cron de purge.
* **Architecture Frontend Admin (`front-end-admin`)** :
  * **Feature dédiée** : `src/app/features/notifications/` (`models/notification.model.ts`, `services/notification.service.ts`, `pages/notification-list/`, `notifications.routes.ts`).
  * **Service réactif `NotificationService`** :
    * Gestion de l'état avec Angular Signals (`notifications`, `unreadCount`, `loading`).
    * Méthodes `getNotifications()`, `getUnreadCount()`, `markAsRead(id)`, `markAllAsRead()`, `loadNotifications()`, `loadUnreadCount()`.
    * Mise à jour réactive automatique du signal `unreadCount` lors des marquages comme lu.
  * **Cloche & Dropdown Topbar (`AppTopbarComponent`)** :
    * Bouton cloche `pi pi-bell` avec badge dynamique `unreadCount` (masqué automatiquement si `unreadCount === 0`, aucun "0" affiché).
    * Panel dropdown réactif avec en-tête ("NOTIFICATIONS" + action "Tout marquer comme lu"), liste des 5 dernières notifications (dot indicateur, titre, référence, message, date), et footer "VOIR TOUTES LES NOTIFICATIONS".
    * Fermeture automatique au clic à l'extérieur (`@HostListener('document:click')`).
    * Clic sur une notification : marquage comme lu + mise à jour compteur + navigation directe vers la commande concernée (`/orders?orderId=...`).
  * **Page Notifications Complète (`/notifications`)** :
    * En-tête de page standardisé Maison M (`app-page-header`) avec breadcrumb `Communication / Notifications`.
    * Onglets de filtre interactifs : `[ Toutes (total) ]` et `[ Non lues (count) ]`.
    * Action globale : bouton "Tout marquer comme lu".
    * Rendu soigné conforme au Design System Maison M Admin (surface blanche, bordure 1px, typographie soignée, pastille dorée pour les non lues, badges discrets).
    * **Persistance totale de l'historique** : aucune notification n'est supprimée après lecture, conservation intégrale des données.
  * **Navigation Notification $\rightarrow$ Commande** :
    * `OrderListComponent` écoute le paramètre de requête `orderId` (`queryParams: { orderId: ... }`) et ouvre automatiquement la modale de détails (`OrderDetailsComponent`) de la commande ciblée sans rechargement.
  * **Intégration Menu Sidebar** :
    * Nouvelle section "Communication" avec entrée "Notifications" (`pi pi-fw pi-bell`, routerLink `['/notifications']`).
  * **Compilations & Vérifications** :
    * Backend : `./mvnw compile` et `./mvnw -DskipTests package` BUILD SUCCESS.
    * Frontend : `npm run build` réussi avec 0 erreur et 0 warning (budgets SCSS respectés).

---

## 10. Sales Module V1 (Admin Métier) — DONE

Module de consultation et d'analyse des ventes Maison M implémenté selon la règle métier fondamentale :
> **Une vente = une commande `Order` au statut `CONFIRMED`.**  
> `PENDING` = pas une vente. `CANCELLED` = pas une vente.  
> Aucune entité `Sale`, aucune table `sales`, aucun recalcul dans une table tierce. `Order` reste la source unique de vérité.

### Backend (`back-end/ecommerce-api`)
* **Champ `confirmedAt` sur `Order`** :
  * Ajout d'une colonne nullable `confirmed_at` (`LocalDateTime confirmedAt`) sur `Order`.
  * Renseigné une seule fois lors de la transition réelle `OrderService.confirm(id)` (`confirmedAt = LocalDateTime.now()`).
  * Non altéré par la suite. Anciennes commandes `CONFIRMED` avec `confirmedAt == null` conservées telles quelles sans données inventées.
  * Intégré au DTO `OrderDto` et à `OrderMapper`.
* **Repository `OrderRepository`** :
  * Requêtes JPQL dédiées avec chargement optimisé des `items` via `@EntityGraph(attributePaths = {"items"})` :
    * `findAllConfirmedSales()` : triées par `o.confirmedAt DESC, o.id DESC`.
    * `findConfirmedSalesBetween(start, end)` : intervalle semi-ouvert `[startDate 00:00:00, (endDate + 1 jour) 00:00:00)` garantissant l'inclusion intégrale de la journée finale sans erreur d'arrondi sur les fractions de seconde.
    * Tri strict sur colonnes directes de l'entité (`ORDER BY o.confirmedAt DESC, o.id DESC`), éliminant l'erreur PostgreSQL `for SELECT DISTINCT, ORDER BY expressions must appear in select list`.
* **Calcul des KPI côté Backend (`SalesService`)** :
  * Déduplication en mémoire (`.distinct()`) des entités issues de la jointure collection `@EntityGraph`.
  * Calculs financiers strictement en `BigDecimal` (3 décimales, arrondi `RoundingMode.HALF_UP`) :
    * **Chiffre d'Affaires** : $\sum \text{Order.totalAmount}$ des commandes CONFIRMED.
    * **Nombre de Ventes** : nombre de commandes CONFIRMED.
    * **Articles Vendus** : $\sum \text{OrderItem.quantity}$ (somme réelle des pièces vendues, pas la taille de la liste).
    * **Panier Moyen** : $\text{CA} / \text{NombreVentes}$ (ou 0 si aucune vente, aucune division par zéro).
* **DTOs dédiés (`com.ecommerce.sales.dto`)** :
  * `SaleDto` : `id`, `reference`, `customerName`, `customerPhone`, `confirmedAt`, `createdAt`, `totalQuantity`, `total`, `status`.
  * `SalesStatsDto` : `revenue`, `salesCount`, `itemsSold`, `averageOrderValue`.
* **Contrôleur REST Admin (`AdminSalesController`)** :
  * `GET /api/admin/sales` : liste filtrable par `startDate` et `endDate` (ISO-8601).
  * `GET /api/admin/sales/stats` : métriques KPI filtrables par `startDate` et `endDate`.
  * Endpoints en lecture seule stricte (aucun `POST`, `PUT`, `DELETE`).

### Frontend Admin (`front-end-admin`)
* **Feature dédiée** : `src/app/features/sales/` :
  * `models/sale.model.ts` : interfaces `Sale`, `SalesStats`, type `PeriodFilterType`.
  * `services/sales.service.ts` : client HTTP appelant `/api/admin/sales` et `/api/admin/sales/stats`.
  * `sales.routes.ts` : route lazy-loadée vers `SalesListComponent`.
  * `pages/sales-list/` (`component.ts`, `component.html`, `component.scss`) :
    * **Barre de filtres de période** : boutons rapides [ Toutes ] (sélectionné par défaut), [ Aujourd'hui ], [ 7 jours ], [ 30 jours ], et mode [ Personnalisée ] avec inputs de dates et bouton Appliquer. Suppression complète de la mention redondante "Période active".
    * **Cartes KPI** : 4 cartes au design Maison M (aubergine `#4C1D45`, or `#C6A15B`, surfaces blanches, bordures discrètes) affichant CA (DT), Ventes, Pièces vendues et Panier moyen (DT).
    * **Tableau des Ventes** : table PrimeNG listant référence, client, téléphone, date de vente (`confirmedAt`, ou tiret `—` si absent), quantité d'articles, total TTC avec pipe de devise DT, statut avec tag succès vert discret, et bouton d'action pour ouvrir le dialogue de détails.
    * **Feedback unifié (anti-doublon toasts)** : délégation des notifications d'erreurs HTTP à l'intercepteur global `errorInterceptor` sans doublon dans le composant.
    * **Détail d'une vente** : réutilisation directe du composant partagé existant `<app-order-details>` sans duplication.
    * **États vides et chargement** : spinner et illustration sobre pour l'absence de vente sur la période.
* **Intégration Navigation Sidebar (`AppMenuComponent`)** :
  * Entrée "Ventes" sous la section "Navigation" (`pi pi-fw pi-chart-line`, route `/sales`), positionnée logiquement entre "Commandes" et "Stock".
* **Routage global (`app.routes.ts`)** :
  * Déclaration de la route `sales` avec protection `AuthGuard`.

---

## 11. Bon de commande V1 (Admin Métier) — DONE

Génération et impression d'un bon de commande professionnel Maison M depuis l'administration :
> **Représentation imprimable exclusive d'une commande `Order` existante.**  
> Aucune entité `PurchaseOrder`, `OrderDocument` ou `Invoice`. Aucune table créée.  
> Opération 100% READ-ONLY : aucun impact sur le statut, le stock, les ventes ou les notifications.

### Frontend Admin (`front-end-admin`)
* **Page Bon de commande dédiée** :
  * Composant standalone : `src/app/features/orders/pages/order-document/order-document.component` (`.ts`, `.html`, `.scss`).
  * Routes dédiées dans `orders.routes.ts` : `/orders/:id/document` et `/orders/:id/print`.
  * Récupération transparente des données via l'API existante `GET /api/admin/orders/{id}` sans aucun nouvel endpoint backend.
* **Mise en page & Design Maison M** :
  * Feuille A4 portrait soignée, style minimaliste luxe (fond blanc, typographie noire, accent champagne discret `#C6A15B`, généreux espaces blancs).
  * Wordmark officiel `MAISON M` / `HAUTE MAROQUINERIE`.
  * Titre `BON DE COMMANDE`, référence officielle `CMD-YYYY-XXXX`, date et statut français (`En attente`, `Confirmée`, `Annulée`).
  * Bloc client complet : destinataire, téléphone, e-mail, adresse de livraison, instructions.
  * Tableau des articles avec snapshots historiques (produit, référence SKU, prix unitaire, quantité, total).
  * Total de la commande en `DT` à 3 décimales et comptage total d'unités (`SUM(OrderItem.quantity)`).
  * Bannière dédiée `COMMANDE ANNULÉE` si la commande est annulée.
* **Impression & Export PDF (`window.print()`)** :
  * Bouton d'action "Imprimer / Enregistrer PDF".
  * Styles CSS `@media print` et `@page { size: A4 portrait; margin: 12mm 15mm; }` masquant automatiquement sidebar, topbar, navigation, breadcrumbs, boutons et toasts.
  * Export PDF direct et natif via la boîte de dialogue d'impression du navigateur sans stockage serveur.
* **Points d'accès** :
  * Bouton `[ Bon de commande ]` (`pi pi-print`) ajouté dans le pied de page du dialogue de détails (`OrderDetailsComponent`).
  * Action rapide d'impression (`pi pi-print`) ajoutée dans le tableau de la liste des commandes (`OrderListComponent`).

---

## 12. Messages, Réclamations & Contact V1 — DONE

Module unifié de gestion des demandes de contact et réclamations clients pour la Maison M :
> **Module technique et métier unique pour CONTACT et COMPLAINT.**  
> Stockage direct en base PostgreSQL (`contact_messages`) via JPA/Hibernate (`ddl-auto=update`).  
> **Module strictement indépendant du système de Notifications** (aucune notification générée, pas d'événement `NEW_CONTACT` ou `NEW_COMPLAINT`).  
> **Aucun envoi d'email** dans cette V1 (la source de vérité est PostgreSQL / Console Admin).  
> **Aucune liaison obligatoire avec une commande** (pas de champ `orderId`, pas de pièce jointe ou upload).  
> **Workflow commande, stock et ventes 100% intact.**

### Backend (`back-end/ecommerce-api`)
* **Modèle Métier & Persistance** :
  * Package : `com.ecommerce.contact`
  * Enum `ContactMessageType` : `CONTACT` (question, renseignement, demande générale), `COMPLAINT` (réclamation client).
  * Entité JPA `ContactMessage` (table `contact_messages`) : `id`, `type`, `fullName`, `email`, `phone` (optionnel), `subject`, `message` (TEXT), `read` (défaut `false`), `createdAt` (`@CreationTimestamp`).
  * Repository `ContactMessageRepository` : `findAllByOrderByCreatedAtDesc()`, `findByTypeOrderByCreatedAtDesc()`, `findByReadFalseOrderByCreatedAtDesc()`, `countByReadFalse()`.
* **DTOs & Validations Jakarta** :
  * `ContactMessageRequest` : validations strictes backend (`@NotNull type`, `@NotBlank @Size(max=100) fullName`, `@NotBlank @Email @Size(max=150) email`, `@Size(max=20) phone`, `@NotBlank @Size(max=150) subject`, `@NotBlank @Size(min=10, max=1000) message`).
  * `ContactMessageDto` : restitution complète pour l'administration.
  * `ContactMessageMapper` : conversion explicite manuelle sans MapStruct.
* **Service Métier (`ContactService`)** :
  * `createMessage(ContactMessageRequest)` : persistance d'un nouveau message avec `read = false` et horodatage.
  * `findAll()` : récupération de la liste triée du plus récent au plus ancien.
  * `findById(Long)` : consultation du détail d'un message (avec `ResourceNotFoundException`).
  * `markAsRead(Long)` : passage de l'état `read` à `true`.
  * `countUnread()` : comptage dynamique des messages non lus.
* **Endpoints REST** :
  * `POST /api/public/contact` : PUBLIC (accessible sans JWT), validation et persistance, retourne `201 CREATED` avec `ApiResponse`.
  * `GET /api/admin/contact-messages` : ADMIN uniquement (JWT + ROLE_ADMIN), liste triée.
  * `GET /api/admin/contact-messages/{id}` : ADMIN uniquement, détail d'un message.
  * `PUT /api/admin/contact-messages/{id}/read` : ADMIN uniquement, marquage lu.
  * `GET /api/admin/contact-messages/unread-count` : ADMIN uniquement, comptage non lus.

### Frontend Client (`front-end-client`)
* **Page "Contactez l'Atelier" fonctionnelle** :
  * Modèles TypeScript : `ContactMessageType`, `ContactMessageRequest`, `ContactMessageResponse` dans `models/contact.model.ts`.
  * Service Angular : `ContactService` dans `services/contact.service.ts` appelant `POST /api/public/contact`.
  * Formulaire réactif enrichi d'un sélecteur élégant et sobre pour le **Type de demande** :
    * `Renseignement / Contact` (`CONTACT`)
    * `Réclamation` (`COMPLAINT`)
  * Remplacement de la simulation locale `setTimeout` par le véritable appel HTTP asynchrone.
  * Bouton "Envoyer le message" avec loader PrimeNG `pi pi-spin pi-spinner` actif pendant la transmission.
  * Gestion du succès : affichage du bloc de confirmation "MESSAGE TRANSMIS" et réinitialisation du formulaire.
  * Gestion des erreurs : affichage d'un bandeau d'alerte discret en cas d'échec serveur sans écraser les données saisies.

### Frontend Admin (`front-end-admin`)
* **Page "Messages & Réclamations"** :
  * Titre officiel : *Messages & Réclamations*, sous-titre : *Demandes de contact et réclamations clients Maison M*.
  * Service Angular : `AdminContactService` étendant `BaseApiService` avec signaux réactifs (`messages`, `unreadCount`, `loading`).
  * Toolbar avec onglets de filtrage réactifs :
    * `Tous` (avec badge total)
    * `Contacts` (avec badge)
    * `Réclamations` (avec badge)
    * `Non lus` (avec badge accentué si > 0)
  * Champ de recherche en temps réel filtrant sur nom, e-mail, téléphone, sujet et contenu.
  * Bouton "Actualiser" avec indicateur de chargement.
  * Tableau PrimeNG (`p-table`) avec colonnes : Type (badges sobres distincts Contact vs Réclamation), Client, Sujet, Contact, Date formatée, Statut (Non lu / Lu), Action ("Voir").
  * Empty State conditionnel : `<app-empty-state>` affiché uniquement quand la base ne contient aucun message ("Aucun message ou réclamation reçu").
  * Dialogue de consultation (`p-dialog`) : affichage soigné de tous les détails (client, coordonnées cliquables mailto/tel, sujet, date, message complet).
  * Marquage lu automatique à l'ouverture d'un message non lu (`PUT /api/admin/contact-messages/{id}/read`) avec mise à jour instantanée de l'UI et du compteur.
* **Compteur non lu dans le menu latéral** :
  * Entrée mise à jour : `Messages & Réclamations` (`/contact`).
  * Badge discret affiché à côté de l'entrée avec le nombre de messages non lus (masqué si 0).
  * Mise à jour réactive via Angular `effect()` et support du badge dans `app-menuitem.component`.

---

## 13. Dashboard Admin V1 — DONE

Tableau de bord d'accueil premium, réactif et opérationnel pour le Back-Office Maison M (`front-end-admin`) :
> **Architecture Option A (100% Frontend Orchestration)** : Le composant Dashboard orchestre directement les services Angular existants (`SalesService`, `OrderService`, `StockService`, `AdminContactService`, `NotificationService`).
> **Zéro modification backend** : 0 nouveau contrôleur, 0 nouveau service, 0 nouvelle entité, 0 nouvelle table, 0 nouvel endpoint.
> **Règles métier strictement respectées** : Vente = `Order` avec `status === 'CONFIRMED'`. Nombre d'articles = `getTotalArticleCount(items)` (somme des quantités) et jamais `items.length`. Seuil de stock faible = `LOW_STOCK_THRESHOLD = 3`.
> **Isolation des filtres temporels** : Les filtres de période (`ALL`, `TODAY`, `LAST_7_DAYS`, `LAST_30_DAYS`) ciblent **exclusivement** les métriques et graphiques de Ventes (basées sur `confirmedAt`). Les indicateurs opérationnels restent l'état réel et permanent du magasin.

### Architecture & Composants Clés
* **Header & Sélecteur de Période** :
  * Sélecteur segmenté élégant : `Tout`, `Aujourd'hui`, `7 derniers jours`, `30 derniers jours` (défaut : `ALL`).
  * Rafraîchissement ciblé et instantané : lors d'un changement de filtre, seul le bloc Ventes est recalculé/rechargé sans perturber les données opérationnelles.
* **Zone 1 — KPI Business** :
  * *Chiffre d'affaires* : calculé depuis `SalesStats.revenue` (formaté en devise TND/DT).
  * *Total commandes* : nombre brut de commandes toutes confondues (`orders.length`).
  * *Ventes confirmées* : volume de commandes validées (`SalesStats.salesCount`).
  * *Panier moyen* : valeur moyenne par commande confirmée (`SalesStats.averageOrderValue`).
* **Zone 2 — Indicateurs Opérationnels Permanents** :
  * *Commandes en attente* : commandes en statut `PENDING` nécessitant un traitement admin.
  * *Stock faible* : articles dont `stockQuantity > 0 && stockQuantity <= 3` (seuil officiel Maison M).
  * *Ruptures de stock* : articles dont `stockQuantity === 0`.
  * *Réclamations non lues* : messages filtrés avec `type === 'COMPLAINT' && !read`.
* **Zone 3 — Graphique d'Évolution des Ventes** :
  * Courbe fluide Chart.js 4.4.2 via PrimeNG `p-chart` (`type="line"`).
  * Palette de prestige : ligne dorée champagne (`#C6A15B`), gradient de remplissage translucide, points d'ancrage avec effet hover.
  * Agrégation dynamique côté frontend :
    * `ALL` : regroupement chronologique mensuel par `YYYY-MM`.
    * `TODAY`, `LAST_7_DAYS`, `LAST_30_DAYS` : regroupement chronologique par jour `YYYY-MM-DD`.
  * Empty state dédié lorsqu'aucune vente n'est enregistrée sur la période sélectionnée.
* **Zone 4 — Commandes Récentes (Max 5)** :
  * Tableau compact avec référence formatée (`formatOrderReference`), date, nom du client, nombre réel d'articles (`getTotalArticleCount`), montant total et tag de statut stylisé (`PENDING`, `CONFIRMED`, `CANCELLED`).
  * Lien direct vers `/orders` pour gestion détaillée.
* **Zone 5 — Alertes Stock Prioritaires (Max 5)** :
  * Filtrage strict des articles à risque (`stockQuantity <= 3`), triés par ordre de criticité croissante (ruptures `0` d'abord, puis `1`, `2`, `3`).
  * Vignette produit avec gestionnaire de repli (`ProductImageService.getProductMainImageUrl`), badge de stock contrasté, et lien direct vers `/stock`.
* **Zone 6 — Flux d'Activité Récente (Max 5)** :
  * Exploitation directe du Signal réactif `NotificationService.notifications()` (zéro intervalle ou polling supplémentaire dupliqué).
  * Affichage des 5 derniers événements horodatés (commandes, seuils de stock, etc.) avec icône et badge de statut lu/non lu.

---

## 14. Current Roadmap

### DONE
- Backend Common (exceptions, responses, file storage)
- Category backend
- Product backend
- ProductImage backend
- Stock simple & Stock Movements Audit Log
- Order / OrderItem
- Archi architecture front-end-admin
- Archi architecture front-end-client
- Category Admin UI (front-end-admin)
- Design System / Global Theme (front-end-admin & front-end-client)
- Product Admin UI (front-end-admin)
- ProductImage Front Admin (front-end-admin)
- Order Front Admin (front-end-admin)
- Auth Admin — Backend + Front Admin (JWT, Security, Guard, Interceptor, Login UI)
- Public Catalog API (Backend)
- Boutique Front Client (front-end-client)
- Client UI Shell / Premium Layout (front-end-client)
- Product Detail Client (front-end-client)
- Cart Client (front-end-client)
- Checkout Client (front-end-client) — Commande invité PENDING, autorité backend des montants, stock inchangé
- Order Tracking Client (front-end-client) — Suivi public par téléphone, DTO confidentiel, prix historiques, stock intact
- Stock Admin UI & Stock Movement History (Backend & Front Admin)
- Module Notifications Admin persistant — Étape 1 (Backend & Front Admin)
- Sales Module V1 — Vue Métier Commandes Confirmées & KPIs (Backend & Front Admin)
- Bon de commande V1 — Vue imprimable / PDF native basée sur Order (Front Admin)
- Notifications Admin temps quasi-réel (Polling centralisé 15s silencieux, sans loader, badges & listes réactives) (Front Admin)
- Messages, Réclamations & Contact V1 (Backend, Front Client & Front Admin)
- Dashboard Admin V1 (Front Admin - Orchestration multi-services, KPIs, Graphique des ventes, Alertes et flux temps réel)

### NEXT
- Admin Order Confirmation & Stock Decrement (validation backend/admin)

### THEN
- Mail
- Admin management

*(No artificial deadlines or arbitrary dates)*

---

## 15. Documentation Update Rule

À partir de maintenant, **après chaque feature ou modification importante** :

1. **Exécuter les tests/builds concernés** (backend `./mvnw test`, frontend `npm run build`).
2. **Vérifier que la feature fonctionne réellement** (comportement fonctionnel, code sans régression).
3. **Mettre à jour `PROJECT_STATUS.md`** (état d'avancement, modules `DONE`, points d'attention).
4. **Mettre à jour `ARCHITECTURE.md`** uniquement si une décision architecturale change.
5. **Mettre à jour `README.md`** uniquement si l'installation, le démarrage ou la structure globale change.

> **IMPORTANT :**  
> Ne jamais marquer une feature `DONE` avant la validation effective des tests/builds.  
> `PROJECT_STATUS.md` doit refléter l'état réel et vérifié du repository.

---

## 16. Database Safety & Testing Policy

* **Protection absolue de la base PostgreSQL réelle (`ecommerce_db`)** :
  * **Interdiction formelle** de créer des données fictives ou des commandes de test via des scripts E2E ou des appels API directes sur la base de données réelle locale.
  * **Interdiction formelle** de modifier le stock réel, d'altérer les statuts de commandes réelles ou de polluer les tables métier de l'application.
* **Opérations automatisées autorisées** :
  * `npm run build` (validation compilation TypeScript, templates et budgets SCSS).
  * `./mvnw test` / tests unitaires et d'intégration Spring Boot avec gestion transactionnelle et rollback automatique (`@Transactional` / `@Rollback`).
  * Mocks (`Mockito`, tests d'isolation).
* **Validation fonctionnelle** :
  * Les tests fonctionnels et les vérifications visuelles sur la base locale réelle sont réservés exclusivement à l'utilisateur en mode **MANUEL**.
  * À la fin de chaque développement, l'agent s'arrête strictement et fournit les scénarios détaillés à tester manuellement par l'utilisateur.

