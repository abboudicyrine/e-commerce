# Architecture

Ce document définit les décisions architecturales stables de la plateforme e-commerce.

---

## Global Architecture

```text
front-end-client (Storefront)
       ↓
     REST
       ↓
back-end / Spring Boot
       ↓
   PostgreSQL

front-end-admin (Back-office)
       ↓
     REST
       ↓
back-end / Spring Boot
       ↓
   PostgreSQL
```

L'application est composée de trois sous-projets indépendants :

1. **`back-end/ecommerce-api`** : API REST Spring Boot unique assurant la logique métier, la persistance et la sécurité.
2. **`front-end-client`** : Application Angular 21 dédiée aux visiteurs et acheteurs (catalogue public, panier, commande invité).
3. **`front-end-admin`** : Application Angular 21 dédiée à l'administration de la boutique (catalogue, stocks, commandes, dashboard).

---

## Backend

### Stack & Technologies
* **Java 21**
* **Spring Boot 3**
* **PostgreSQL** : Base de données relationnelle unique (pas de base H2, même pour les tests d'intégration).
* **Spring Data JPA / Hibernate** : Persistance relationnelle avec transactions managées.
* **Bean Validation (`jakarta.validation`)** : Validation déclarative aux frontières REST (contrats DTO).
* **Spring Security & JWT** :
  * Dépendances présentes (`spring-boot-starter-security`, `jjwt`).
  * Endpoints publics accessibles sans authentification.
  * Authentification JWT dédiée à l'administration (`/api/admin/**`) prévue à la prochaine étape.
* **Spring Mail** : Dépendance intégrée (`spring-boot-starter-mail`) pour les notifications par e-mail (confirmation commande, contact).

### Organisation par Domaines (Domain-Based Packaging)

L'API est organisée par domaines métier sous `com.ecommerce` :

```text
com.ecommerce/
├── common/         # [FONCTIONNEL] Exceptions globales, enveloppes ApiResponse, stockage fichiers
├── category/       # [FONCTIONNEL] CRUD catégories, génération automatique et unicité des slugs
├── product/        # [FONCTIONNEL] CRUD produits, gestion directe du stockQuantity
├── productimage/   # [FONCTIONNEL] Gestion des images de produits et distribution publique
├── order/          # [FONCTIONNEL] Création commande invité, confirmation transactionnelle, annulation
├── stock/          # [FONCTIONNEL] Gestion des mouvements de stock et traçabilité
├── security/       # [FONCTIONNEL] Filtres JWT, provider, configuration de sécurité
├── auth/           # [FONCTIONNEL] Authentification administrateur
├── notification/   # [FONCTIONNEL] Notifications persistantes Admin, type NEW_ORDER, compteur non lu
├── sales/          # [FONCTIONNEL] Vue métier et KPIs des commandes CONFIRMED (lecture seule, pas d'entité Sale)
├── mail/           # [PRÉVU] Service d'envoi d'e-mails asynchrones
├── dashboard/      # [PRÉVU] Statistiques et métriques pour le back-office
└── contact/        # Messages, réclamations et formulaire de contact public
```

> **Note de statut :** Les modules `common`, `category`, `product`, `productimage`, `order`, `stock`, `security`, `auth`, `notification`, `sales` et `contact` sont implémentés et opérationnels. Les modules `mail` et `dashboard` représentent les prochaines étapes de la feuille de route.

---

## Admin Frontend (`front-end-admin`)

L'application d'administration adopte une architecture modulaire inspirée du template Sakai / ONAS, articulée autour de 4 répertoires directeurs :

* **`core/`** : Fondations singleton de l'application.
  * Services applicatifs transversaux (authentification admin, tokens, session).
  * Intercepteurs HTTP (injection du header `Authorization: Bearer <token>`, gestion globale des erreurs 401/403).
  * Guards de routage (`AuthGuard`).
  * Modèles d'état globaux et configuration de base de l'API (`API_BASE_URL`).
* **`layout/`** : Structure squelette et navigation de l'espace d'administration.
  * Composant principal de layout (`AppLayoutComponent`).
  * Barre supérieure (`AppTopbarComponent`), menu latéral (`AppSidebarComponent`, `AppMenuComponent`), pied de page (`AppFooterComponent`).
  * Service de gestion de l'affichage du menu et de l'état responsive (`LayoutService`).
* **`shared/`** : Éléments réutilisables à travers les différentes fonctionnalités.
  * Composants d'interface génériques (dialogues de confirmation, tableaux génériques, sélecteurs d'images).
  * Directives et pipes personnalisés (formatage monétaire, statut de commande).
* **`features/`** : Modules fonctionnels d'administration, isolés et chargés à la demande (*lazy loaded*).
  * `auth/` : Écran de connexion administrateur (`login`).
  * `dashboard/` : Indicateurs clés et graphiques de performance.
  * `categories/` : Gestion du catalogue de catégories.
  * `products/` : Gestion des fiches produits et des images associées.
  * `orders/` : Consultation des commandes et validation du cycle de vie (confirmation, annulation).
  * `sales/` : Consultation et analyse des ventes V1 (KPIs backend, filtrage par période, table de consultation, détail commande).
  * `notifications/` : Historique persistant des notifications Admin (création automatique `NEW_ORDER`), compteur non lu, dropdown Topbar, filtrage toutes/non lues, navigation vers commande.

---

## Client Frontend (`front-end-client`)

L'application storefront applique la même séparation rigoureuse en 4 couches, adaptée aux besoins des visiteurs :

* **`core/`** : Fondations transversales et infrastructure du client.
  * Gestion du panier client (`CartService` avec persistance `localStorage`).
  * Intercepteurs HTTP (gestion des erreurs réseau et notifications).
  * Configuration centrale des endpoints API (`API_BASE_URL`).
* **`layout/`** : Gabarit public du site e-commerce.
  * En-tête client (`AppTopbarComponent` avec recherche et badge panier).
  * Pied de page (`AppFooterComponent` avec liens et informations légales).
  * Conteneur de navigation (`AppLayoutComponent`).
* **`shared/`** : Composants et utilitaires réutilisables du catalogue.
  * Cartes de produit (`ProductCardComponent`), indicateurs de disponibilité en stock, galeries miniatures.
  * Pipes de devise (`priceFormat`) et badges de statut.
* **`features/`** : Parcours utilisateur découpés en sous-dossiers lazy-loadés.
  * `catalog/` : Consultation de la grille de produits et fiche détaillée d'un produit.
  * `cart/` : Affichage, modification des quantités et récapitulatif du panier.
  * `checkout/` : Formulaire de commande invité (*Guest Checkout*) avec saisie des coordonnées et validation.
  * `order-tracking/` : Suivi public de commande par numéro de téléphone sans création de compte.

---

## API Conventions

L'API REST respecte une segmentation stricte de ses chemins d'accès :

* **`/api/public/**`** : Endpoints ouverts à tous les clients, sans authentification requise.
  * Consultation du catalogue (catégories et produits actifs).
  * Consultation du détail produit par slug (`GET /api/public/products/slug/{slug}`).
  * Consultation des images d'un produit (`GET /api/public/products/{productId}/images`).
  * Consultation des fichiers images de produits (`GET /api/public/images/products/{productId}/{fileName}`).
  * Création de commande en mode invité (`POST /api/public/orders`).
  * Suivi de commande par numéro de téléphone (`GET /api/public/orders/tracking?phone=...`) avec DTO public confidentiel, prix historiques et stock invariant.
  * Soumission du formulaire de contact et réclamations (`POST /api/public/contact`).
* **`/api/auth/**`** : Endpoints d'authentification publique.
  * Connexion de l'administrateur (`POST /api/auth/login`).
  * Rafraîchissement éventuel de token (`POST /api/auth/refresh`).
* **`/api/admin/**`** : Endpoints réservés aux administrateurs authentifiés.
  * Gestion des catégories, produits, stocks et images.
  * Consultation et transition d'état des commandes (`confirm`, `cancel`).
  * Ventes (lecture seule) : consultation des ventes CONFIRMED (`GET /api/admin/sales`) et statistiques agrégées (`GET /api/admin/sales/stats`).
  * Notifications persistantes Admin : consultation (`GET /api/admin/notifications`), compteur non lu (`GET /api/admin/notifications/unread-count`), marquage lu (`PUT /api/admin/notifications/{id}/read`), marquer tout lu (`PUT /api/admin/notifications/read-all`).
  * Messages & Réclamations : consultation (`GET /api/admin/contact-messages`), détail (`GET /api/admin/contact-messages/{id}`), marquage lu (`PUT /api/admin/contact-messages/{id}/read`), compteur non lus (`GET /api/admin/contact-messages/unread-count`).
  * Métriques du tableau de bord et gestion des administrateurs.

---

## DTO Strategy

1. **Aucune entité JPA n'est exposée directement via l'API REST** :
   * Les entités JPA (`@Entity`) sont strictement confinées à la couche de persistance.
   * Évite les failles de sécurité (sur-assignation de champs comme `id`, `stockQuantity`, `createdAt`).
   * Évite les erreurs de sérialisation JSON (`LazyInitializationException`, boucles de références bidirectionnelles).
   * Découple le contrat d'API externe des évolutions du schéma de base de données.
2. **Éviter la multiplication inutile des DTOs** :
   * Un DTO unique est utilisé lorsque le payload de requête (`Request`) et le corps de réponse (`Response`) sont fonctionnellement identiques ou quasi-identiques (ex. `CategoryDto`).
   * Des classes distinctes (`CreateOrderRequest`, `OrderResponse`, etc.) ne sont introduites que lorsqu'il existe une réelle différence fonctionnelle, de validation ou de sécurité entre ce qui est reçu et ce qui est retourné.
3. **Mappers manuels explicites** :
   * La conversion entité ↔ DTO est effectuée dans des méthodes de mapping explicites (ex. `toDto()`, `toEntity()`).
   * Aucun framework de mapping automatique par bytecode (pas de MapStruct) pour le MVP : code lisible, débogage immédiat sans dépendance magique au compilateur.

---

## Frontend Rules

* **Organisation Feature-Based** : Chaque domaine fonctionnel vit dans son propre sous-dossier de `features/` regroupant ses composants, services locaux et routes.
* **Composants Standalone** : Utilisation exclusive de composants Angular standalone (`standalone: true`). Aucun `NgModule`.
* **Angular Signals** : Utilisation prioritaire des `signal()`, `computed()` et `effect()` pour la réactivité locale et la gestion d'état.
* **Mode Zoneless** : Activation du mode sans Zone.js via `provideZonelessChangeDetection()` dans `app.config.ts` pour des performances optimales et un contrôle prévisible du rafraîchissement.
* **Lazy Loading** : Chargement différé systématique des routes fonctionnelles via `loadComponent` ou `loadChildren`.
* **Formulaires Réactifs** : Utilisation exclusive de `ReactiveFormsModule` pour tous les formulaires (validation stricte, états typés).
* **Composants UI PrimeNG 21 & Thème Sakai** : Bibliothèque de composants riches (tableaux, dialogues, boutons, champs de saisie, toasts) combinée à Tailwind CSS v4.
* **Design System Centralisé & Charte Graphique (`DESIGN_SYSTEM.md`)** :
  * `DESIGN_SYSTEM.md` est la source de vérité UI/UX partagée pour les deux front-ends (`front-end-admin` et `front-end-client`).
  * Source technique unique par front-end : `src/styles/theme/_tokens.scss` (palette Aubergine `#4C1D45` / Or `#C6A15B`, neutres, sémantiques, light/dark).
  * **Règle absolue** : Les features doivent exclusivement consommer les CSS custom properties globales (`--app-primary`, `--app-surface`, `--app-border`, etc.) ; aucune couleur ne doit être hardcodée dans les composants de feature.
* **Séparation stricte des fichiers de composants** :
  Chaque composant Angular est obligatoirement composé de **3 fichiers séparés** :
  ```text
  nom-du-composant.component.ts
  nom-du-composant.component.html
  nom-du-composant.component.scss
  ```
  **Règle absolue :** Aucun template inline (`template: \`...\``) et aucun style inline (`styles: [...]`).

---

## Business Decisions

* **Pas de `ProductVariant` dans le MVP** :
  Chaque produit correspond à une référence unique (SKU simple). Pas de gestion de déclinaisons taille/couleur dans cette phase pour préserver la simplicité du modèle.
* **`stockQuantity` dans `Product` avec traçabilité immuable `StockMovement`** :
  `Product.stockQuantity` reste la seule et unique source de vérité du niveau de stock actuel en base (`stockQuantity >= 0`). Une table immuable de traçabilité (`StockMovement`, append-only) enregistre chaque variation avec son type (`INITIAL`, `IN`, `OUT`, `ADJUSTMENT`), son horodatage, les stocks avant/après, le motif et la référence de commande associée le cas échéant. Toute modification de stock s'exécute de manière transactionnelle sous verrou pessimiste (`PESSIMISTIC_WRITE`). Les modifications directes de stock via la mise à jour standard d'un produit sont strictement interdites.
* **Pas de compte client / Guest Checkout** :
  Le client final passe commande directement sans création de compte préalable ni authentification. Les informations de livraison (`customerName`, `customerPhone`, `customerEmail`, `deliveryAddress`, `notes`) sont figées directement dans l'entité `Order`.
* **Pas de paiement en ligne dans le MVP** :
  Le flux de paiement en ligne (Stripe, PayPal, passerelles bancaires) est exclu du MVP. Les commandes fonctionnent sur le mode commande directe / paiement à la livraison (Cash on Delivery).
* **Stockage externe des images produit** :
  Les images binaires ne sont pas stockées en base (aucun BLOB/bytea PostgreSQL). Les fichiers physiques sont conservés sur le disque local dans `uploads/products/{productId}/`. Seules les métadonnées relationnelles sont enregistrées en base.
* **Décrément de stock différé à la confirmation** :
  La création d'une commande par un client la place à l'état `PENDING` sans toucher au stock physique. Le décrément effectif du stock a lieu uniquement lorsque l'administrateur confirme la commande (`PUT /api/admin/orders/{id}/confirm`), sous verrou pessimiste (`PESSIMISTIC_WRITE`) pour empêcher toute sur-réservation concurrente.
* **Panier client comme état UX local non autoritaire** :
  Le panier d'achat vit exclusivement dans le front-end client (`CartService` Angular Signals + `localStorage`). Les données du panier constituent un état d'expérience utilisateur (UX) temporaire :
  * Les prix, les stocks disponibles, les totaux de lignes (`lineTotal`) et le sous-total calculés ou stockés dans le front-end ne doivent **JAMAIS** être considérés comme une vérité métier lors du traitement de la commande (*Cart data is client-side UX state. Price, stock and totals stored/calculated in the frontend must never be trusted for order processing*).
  * Lors de la création d'une commande (Checkout), le backend Spring Boot relit obligatoirement les produits depuis PostgreSQL et recalcule l'intégralité des montants de manière souveraine.
* **Absence de réservation ou décrémentation de stock par le panier** :
  L'ajout d'un article au panier, la modification de quantité ou le maintien d'articles dans le panier ne réserve **JAMAIS** et ne décrémente **JAMAIS** l'inventaire en base de données (*Cart operations never reserve or decrement inventory*). Le stock physique reste intégralement disponible pour tout autre acheteur jusqu'à la commande et confirmation.
* **Module Notifications Admin persistant (Maison M — Étape 1)** :
  * Création automatique d'une notification `NEW_ORDER` exclusivement lors de la persistance réussie d'une nouvelle commande client (`POST /api/public/orders`).
  * La notification stocke le type `NEW_ORDER`, le titre ("Nouvelle commande"), le message ("Une nouvelle commande CMD-YYYY-XXXX a été reçue."), la référence backend réelle de commande, le statut `read: false`, ainsi qu'une relation JPA (`@ManyToOne`) vers l'entité `Order`.
  * **Persistance stricte de l'historique** : La lecture d'une notification (`read: true`) ne la supprime **JAMAIS**. Les notifications restent conservées en base de données et consultables à tout moment dans l'espace Notifications. Aucune suppression automatique ni cron de nettoyage n'est appliqué.
  * **Compteur et cloche Topbar** : Affichage d'un badge dynamique sur la cloche d'en-tête uniquement si `unreadCount > 0` (aucun badge "0" affiché). Un dropdown de prévisualisation présente les dernières notifications et permet de naviguer directement vers le détail de la commande concernée.
  * **Absence de temps réel pour cette version** : Pas de WebSocket, SSE, SMS ni Web Push dans le périmètre du MVP ; le rafraîchissement s'effectue au chargement initial du layout et lors des actions de lecture/actualisation.
* **Module Ventes (Sales V1) — Vue métier exclusive des commandes CONFIRMED** :
  * **Règle fondamentale** : Une vente correspond strictement à une commande `Order` dont le statut est `CONFIRMED`. Les commandes `PENDING` ou `CANCELLED` ne sont jamais comptabilisées comme des ventes.
  * **Source de vérité unique** : `Order` et `OrderItem` sont la seule source de vérité. Aucune entité `Sale`, table `sales`, entité `SaleItem` ou `SaleRepository` n'est créée.
  * **Date de confirmation (`confirmedAt`)** : La date métier de la vente est la date de confirmation. Un champ nullable `confirmedAt` est ajouté sur `Order`, valorisé une seule fois lors de la transition réelle `PENDING -> CONFIRMED`. Pour les commandes historiques avec `confirmedAt == null`, elles sont conservées sans altération rétroactive ni fausse date : elles sont naturellement exclues des filtres par période sans provoquer d'erreur, et s'affichent sobrement sans date fictive lors de la consultation globale.
  * **Calcul des KPI côté backend** : Tous les indicateurs clés (chiffre d'affaires, nombre de ventes, quantité d'articles vendus, panier moyen) sont calculés côté backend en `BigDecimal` (arrondi `HALF_UP` à 3 décimales).
  * **Lecture seule absolue** : L'API `/api/admin/sales` n'expose aucune opération de modification ou suppression (`POST`, `PUT`, `DELETE`). Aucune modification d'inventaire, de paiement ou de commande n'est effectuée par ce module.

