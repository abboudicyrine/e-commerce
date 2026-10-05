# Design System Global & Charte Graphique Centralisée

Ce document constitue la **source de vérité UI/UX** partagée entre les deux applications front-end du projet e-commerce :
- **`front-end-admin`** (Back-office d'administration basé sur Sakai / PrimeNG)
- **`front-end-client`** (Boutique e-commerce publique)

> [!IMPORTANT]
> **Source technique principale de vérité** :
> Chaque application possède son fichier source centralisé de tokens :  
> `src/styles/theme/_tokens.scss`  
> Toutes les futures modifications de couleurs, de rayons ou d'espacements doivent être effectuées **dans ce fichier unique par front-end**. Il est formellement interdit de hardcoder des valeurs de couleur dans les composants de feature.

---

## 1. Philosophie Visuelle

L'identité visuelle de la marque Maison M repose sur un univers **luxe moderne, sobre et intemporel** partagé entre la boutique client et la console d'administration :
- **Noir Luxe (#181517)** comme couleur maîtresse et signature structurante : profonde, élégante et sans compromis.
- **Champagne / Or (#C6A15B)** comme accent raffiné, utilisé avec parcimonie pour souligner l'excellence sans saturer l'interface.
- **Fonds chauds Ivoire (#FAF9F7)** et **Surfaces nettes (#FFFFFF)** offrant une lisibilité optimale et une sensation d'épure artisanale.
- **Thème sombre harmonisé** : des fonds noirs profonds (`#110E11`) et surfaces sombres (`#181518`), associant le blanc ivoire (`#F6F4F5`) et l'or champagne (`#D4B473`).

> [!IMPORTANT]
> **AUBERGINE RETIRÉE DE LA CHARTE ACTIVE.**  
> Les anciennes teintes aubergine (`#4C1D45`, `#632A59`, `#24121F`, `#32182C`) ont été définitivement retirées de l'ensemble du front-end admin et alignées sur la charte officielle Maison M.

---

## 2. Palette de Couleurs & Rôles

### 2.1 Couleurs de Marque (Brand)

| Rôle | Variable SCSS | CSS Custom Property | Valeur HEX / RGBA | Utilisation |
| :--- | :--- | :--- | :--- | :--- |
| **Signature (Noir Luxe)** | `$primary` / `$admin-brand` | `--app-primary` / `--admin-brand` | `#181517` | Actions principales, navigation, sidebar, boutons primaires |
| **Primary Hover** | `$primary-hover` / `$admin-brand-hover` | `--app-primary-hover` / `--admin-brand-hover` | `#2E282D` | États de survol des boutons primaires, survols menu |
| **Deep / Active** | `$admin-brand-active` | `--admin-brand-active` | `#0F0D0F` | États pressés/actifs des boutons primaires |
| **Primary Soft** | `$primary-soft` / `$admin-brand-soft` | `--app-primary-soft` / `--admin-brand-soft` | `#F0EDEE` | Sélections légères, survols subtils, badges primaires |
| **Champagne (Accent)** | `$accent` / `$admin-accent` | `--app-accent` / `--admin-accent` | `#C6A15B` | Détails premium, indicateur actif menu, détails logo |
| **Champagne Soft** | `$accent-soft` / `$admin-accent-soft` | `--app-accent-soft` / `--admin-accent-soft` | `#E8D7AE` | Arrière-plans d'accent discrets, tags d'accent |

> [!WARNING]
> Le Champagne (`#C6A15B`) reste un **ACCENT**. Il ne doit pas saturer l'écran ni servir de background pour tous les boutons. La couleur primaire d'action est le Noir Luxe (`#181517`).

---

### 2.2 Couleurs Neutres (Light Mode)

| Rôle | Variable SCSS | CSS Custom Property | Valeur HEX | Utilisation |
| :--- | :--- | :--- | :--- | :--- |
| **Background** | `$background` | `--app-background` | `#FAF9F7` | Arrière-plan global de l'application (fond chaud) |
| **Surface** | `$surface` | `--app-surface` | `#FFFFFF` | Cartes, conteneurs, topbar, header, sidebar, dialogs |
| **Text Primary** | `$text-primary` | `--app-text` | `#211820` | Titres, corps de texte principal, données importantes |
| **Text Secondary**| `$text-secondary` | `--app-text-secondary` | `#746B72` | Sous-titres, libellés secondaires, placeholders, métadonnées |
| **Border** | `$border` | `--app-border` | `#E8E1E6` | Séparateurs, bordures d'inputs, contours de tableaux et cartes |

---

### 2.3 Couleurs Sémantiques

Les couleurs sémantiques conservent scrupuleusement leur signification universelle :

| Statut | Variable SCSS | CSS Custom Property | Valeur HEX | Signification |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | `$success` | `--app-success` | `#22C55E` | Succès, actif, payé, confirmation, stock disponible |
| **Warning** | `$warning` | `--app-warning` | `#F59E0B` | Avertissement, en attente, stock faible, alerte |
| **Danger** | `$danger` | `--app-danger` | `#EF4444` | Erreur, inactif, annulé, suppression, validation échouée |
| **Info** | `$info` | `--app-info` | `#3B82F6` | Information, statut neutre, notifications système |

---

### 2.4 Mode Sombre (Dark Mode)

En mode sombre (`.app-dark`), les surfaces ne sont pas un noir brut ou un gris froid, mais un univers chaleureux teinté aubergine :

| Rôle | Variable SCSS | CSS Custom Property (Dark) | Valeur HEX / RGBA |
| :--- | :--- | :--- | :--- |
| **Dark Background** | `$dark-background` | `--app-background` | `#141113` |
| **Dark Surface** | `$dark-surface` | `--app-surface` | `#1E191D` |
| **Dark Elevated Surface** | `$dark-surface-elevated` | `--app-surface-elevated` | `#282226` |
| **Dark Text Primary** | `$dark-text-primary` | `--app-text` | `#F5F3F5` |
| **Dark Text Secondary** | `$dark-text-secondary` | `--app-text-secondary` | `#A89FA6` |
| **Dark Border** | `$dark-border` | `--app-border` | `#352B33` |
| **Dark Primary** | `$dark-primary` | `--app-primary` | `#9D5390` |
| **Dark Primary Hover** | `$dark-primary-hover` | `--app-primary-hover` | `#B365A4` |
| **Dark Primary Soft** | `$dark-primary-soft` | `--app-primary-soft` | `rgba(157, 83, 144, 0.22)` |
| **Dark Accent** | `$dark-accent` | `--app-accent` | `#D4B473` |

---

## 3. Tokens Structurels

### 3.1 Rayons de Bordure (Radius)

- `$radius-xs`: `4px` (petits badges, tooltips)
- `$radius-sm`: `6px` (`--app-radius-sm` - inputs, tags, boutons compacts)
- `$radius-md`: `10px` (`--app-radius-md` - boutons, cartes internes)
- `$radius-lg`: `14px` (`--app-radius-lg` - cartes, dialogs, conteneurs)
- `$radius-xl`: `20px` (`--app-radius-xl` - pills, modales larges)
- `$radius-full`: `9999px` (`--app-radius-full` - avatars, badges ronds, pills flottantes)

### 3.2 Espacements (Spacing)

- `$spacing-xs`: `0.25rem` (4px)
- `$spacing-sm`: `0.5rem` (8px)
- `$spacing-md`: `1rem` (16px)
- `$spacing-lg`: `1.5rem` (24px)
- `$spacing-xl`: `2rem` (32px)
- `$spacing-2xl`: `3rem` (48px)

### 3.3 Ombres & Élévations (Shadows)

- `$shadow-sm`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
- `$shadow-card`: `0 4px 6px -1px rgba(76, 29, 69, 0.05), 0 2px 4px -2px rgba(76, 29, 69, 0.05)`
- `$shadow-md`: `0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.06)`
- `$shadow-lg`: `0 10px 15px -3px rgba(76, 29, 69, 0.08), 0 4px 6px -4px rgba(76, 29, 69, 0.04)`

---

## 4. Typographie

- **Police principale** : Système / Inter / Lato (`sans-serif`)
- **Titre de page (H1 / `.app-page-title`)** : `1.75rem` à `2rem`, `font-weight: 800`, `color: var(--app-text)`, `letter-spacing: -0.025em`
- **Titre de section (H2 / `.app-section-title`)** : `1.35rem`, `font-weight: 700`, `color: var(--app-text)`
- **Sous-titre (H3)** : `1.15rem`, `font-weight: 600`
- **Corps de texte (P / `.app-body-text`)** : `0.925rem`, `line-height: 1.6`, `color: var(--app-text)`
- **Texte secondaire (`.app-secondary-text` / `.text-secondary`)** : `0.875rem`, `color: var(--app-text-secondary)`
- **Libellé formulaire (Label / `.app-label`)** : `0.875rem`, `font-weight: 600`, `color: var(--app-text)`

---

## 5. Composants Communs

### 5.1 Boutons
- **Primary** : Fond `var(--app-primary)`, texte `#ffffff`, bordure `var(--app-primary)`. Hover : `var(--app-primary-hover)`.
- **Accent** : Fond `var(--app-accent)`, texte `#ffffff`, bordure `var(--app-accent)`.
- **Outlined / Text** : Fond transparent, texte `var(--app-primary)`. Hover : fond `var(--app-primary-soft)`.

### 5.2 Formulaires
- **Inputs & Textareas** : Bordure `var(--app-border)`, fond `var(--app-surface)`, texte `var(--app-text)`.
- **Focus state** : Bordure `var(--app-primary)`, anneau de focus `0 0 0 0.2rem rgba(76, 29, 69, 0.15)`.
- **Erreurs** : Libellé d'erreur en `var(--app-danger)`.

### 5.3 Tableaux (PrimeNG DataTable)
- **Header (`th`)** : Fond `var(--app-primary)`, texte `#ffffff`, typographie majuscule 700, bordure `var(--app-border)`.
- **Survol Header triable** : Fond `var(--app-primary-hover)`.
- **Lignes (`tbody tr`)** : Fond transparent ou `var(--app-surface)`, texte `var(--app-text)`.
- **Survol Ligne (`hover`)** : Fond `var(--app-primary-soft)` pour un survol fluide et harmonieux.

### 5.4 Dialogues & Modales
- **Boîte de dialogue** : Fond `var(--app-surface)`, bordure `1px solid var(--app-border)`, rayon `var(--app-radius-lg)`.
- **En-tête & Pied de page** : Délimités par `1px solid var(--app-border)`, boutons alignés avec annulation en bouton texte et confirmation en bouton primaire.

### 5.5 Cartes (Cards)
- **Card standard** : Fond `var(--app-surface)`, bordure `1px solid var(--app-border)`, rayon `var(--app-radius-lg)`, ombre `var(--app-shadow-card)`.

---

## 6. Architecture SCSS Cible

Chaque front-end structure ses styles selon l'architecture suivante :

```
src/styles/
├── theme/
│   ├── _tokens.scss     <- SOURCE DE VÉRITÉ TECHNIQUE
│   ├── _light.scss      <- Mappings CSS variables en mode clair
│   ├── _dark.scss       <- Mappings CSS variables en mode sombre
│   └── _primeng.scss    <- Harmonisation des composants PrimeNG
│
├── base/
│   ├── _global.scss     <- Reset, html, body, liens
│   └── _typography.scss <- Conventions de titres, textes, labels
│
├── components/
│   ├── _buttons.scss    <- Classes utilitaires boutons
│   ├── _forms.scss      <- Classes utilitaires formulaires
│   ├── _tables.scss     <- Classes utilitaires tableaux
│   ├── _dialogs.scss    <- Conventions modales
│   └── _cards.scss      <- Conventions cartes
│
└── styles.scss          <- Point d'entrée principal SCSS
```

---

## 7. Règles Spécifiques aux Applications

### 7.1 front-end-admin (Back-office)
- Intégration Sakai native : La sidebar, le topbar et le layout consomment directement les tokens globaux `--app-*`.
- **Sidebar** :
  - Fond `var(--app-surface)`, bordure `var(--app-border)`.
  - Élément actif du menu : fond `var(--app-primary)`, texte blanc, et barre d'accentuation or `var(--app-accent)` sur le bord intérieur gauche.
  - Élément survolé (non actif) : fond `var(--app-primary-soft)`, icône en `var(--app-primary)`.
- **Topbar** :
  - Fond `var(--app-surface)`, bordure inférieure `var(--app-border)`.
  - Logo et icônes d'action en `var(--app-primary)` / `var(--app-text)`.
- **Category (première feature conforme)** :
  - Table, pagination, badges et dialogue de création/modification utilisent nativement les tokens et presets PrimeNG Aubergine.

### 7.2 front-end-client (Storefront / Luxury Minimal Layout — MAISON M STOREFRONT)

#### Charte Visuelle Storefront — Black / Ivory / Champagne

Direction : **BLACK / IVORY / CHAMPAGNE** (Maison de luxe, minimaliste, élégante, éditoriale, intemporelle).

| Rôle | Token SCSS | CSS Custom Property | Valeur HEX | Utilisation |
| :--- | :--- | :--- | :--- | :--- |
| **Primary / Signature Black** | `$primary` / `$storefront-signature` | `--app-primary` / `--storefront-signature` | `#181517` | Actions principales (CTA), structure, navigation |
| **Black Hover** | `$primary-hover` / `$storefront-signature-hover` | `--app-primary-hover` / `--storefront-signature-hover` | `#2E282D` | Survol des boutons et actions principales |
| **Black Active** | `$storefront-active` | — | `#0F0D0F` | État actif/enfoncé des boutons primaires |
| **Ivory Background** | `$background` / `$storefront-bg` | `--app-background` / `--storefront-background` | `#FAF9F7` | Arrière-plan ivoire chaud |
| **Surface** | `$surface` / `$storefront-surface` | `--app-surface` / `--storefront-surface` | `#FFFFFF` | Cartes, panneaux, surfaces nettes |
| **Champagne Accent** | `$accent` / `$storefront-accent` | `--app-accent` / `--storefront-accent` | `#C6A15B` | Petits labels, eyebrows, séparateurs, détails discrets |
| **Accent Soft** | `$accent-soft` / `$storefront-accent-soft` | `--app-accent-soft` / `--storefront-accent-soft` | `#E8D7AE` | Arrière-plans d'accent très doux |

- **Architecture Shell Client** : Structure tripartite `AppLayoutComponent` (`StoreHeaderComponent`, `<main class="store-layout-content app-container">`, `StoreFooterComponent`).
- **Conteneur Global Unique (`.app-container`)** :
  - `width: 100%`, `max-width: 1280px`, `margin-inline: auto`.
  - Padding responsive : `1.25rem` (mobile), `2rem` (tablette), `2.5rem` (desktop).
  - Source unique de largeur partagée par Boutique, Fiche Produit, Panier et Checkout.
- **Header & Navigation Desktop** :
  - `position: sticky; top: 0; z-index: 1000;` avec hauteur adaptative (`4.25rem` au repos, `3.75rem` au défilement `.header-scrolled`).
  - Wordmark typographique haut de gamme `E · SHOP` avec séparateur or `·` (`--app-accent`) et sous-titre éditorial en micro-capitales espacées.
  - Liens de navigation avec état actif subtil : texte noir signature (`--app-primary`) + soulignement or animé 2px (`--app-accent`).
  - Actions d'en-tête épurées : bouton bascule de thème (`sun`/`moon`) et icône panier sans logique fictive.
- **Header & Drawer Mobile** :
  - Structure mobile : Bouton menu hamburger à gauche, Wordmark au centre, actions (thème et panier) à droite.
  - Tiroir latéral PrimeNG `p-drawer` avec en-tête de marque, fermeture automatique au clic et lors de chaque navigation (`NavigationEnd`).
- **Cartes Produits (`.product-card`)** :
  - Image dominante au ratio carré équilibré `1:1`, sans déformation (`object-fit: cover`), zoom subtil au survol.
  - Suppression de la surcharge visuelle : aucun badge superflu en cas de disponibilité ; affichage sobre d'une pastille discrète uniquement en cas de rupture de stock.
  - Eyebrow de catégorie en or sobre (`--app-accent`), titre épuré et prix proéminent en noir signature (`--app-primary`).
- **Pied de Page (`StoreFooterComponent`)** :
  - Grille sobre à 3 colonnes : Vision de marque Maison M, Navigation vers les routes existantes réelles (zéro lien mort), et engagements de service concrets (livraison, commande directe sans compte, authenticité).
- **Mode Sombre Natif** : Mappings stricts des variables CSS sans aucune couleur hardcodée.

### 7.3 Storefront Phase 1 : Luxury Editorial Storefront (Maison M)

La refonte visuelle Phase 1 instaure les codes de la haute maroquinerie et du luxe éditorial sur la page d'accueil, l'en-tête et la navigation :

- **Principes Directeurs** :
  - **Media First** : Vidéo Hero plein écran (`100svh`), visuels éditoriaux dominants au ratio noble (4:5, 3:4), suppression des bordures épaisses et ombres artificielles.
  - **Minimal Navigation** : Suppression du bandeau massif au profit d'un en-tête épuré à 3 colonnes garantissant un centrage optique et mathématique absolu du logo `MAISON M` à tout niveau de zoom ou responsive.
  - **Editorial Spacing** : Respiration verticale généreuse (6rem à 10rem), composition asymétrique créant une narration de marque plutôt qu'une simple grille de produits.
  - **Restrained Brand Colors** : L'ivoire (`#FAF9F7`), le blanc et le texte sombre (`#181517`) constituent la toile de fond majeure ; le noir signature (`#181517`) et le champagne doré (`#C6A15B`) interviennent en signature et ponctuation délicate.
  - **Immersive Hero & Fallback Sûr** : Balise vidéo HTML5 autonome sans dépendance JavaScript superflue (`autoplay`, `muted`, `loop`, `playsinline`) accompagnée d'un fallback atmosphérique cinématographique sombre en cas d'absence temporaire des fichiers mp4.
  - **Subtle Motion** : Animations contenues (micro-zoom `1.025x` au survol, transition d'en-tête à 200ms, glissement latéral du tiroir), avec désactivation complète en cas de `prefers-reduced-motion: reduce`.
- **Comportement de l'En-tête (`StoreHeaderComponent`)** :
  - *Au-dessus du Hero* : Transparent, texte et icônes clairs (`#ffffff`), logo inversé blanc pur (`filter: brightness(0) invert(1)`).
  - *Après défilement (> 40px) ou hors Home* : Hauteur compacte (60px), fond ivoire/surface translucide avec flou dynamique (`backdrop-filter: blur(16px)`), typographie sombre, bordure inférieure discrète.
- **Tiroir de Navigation (`p-drawer.luxury-drawer`)** :
  - Déploiement latéral gauche respirant (420px sur desktop, plein écran fluide sur mobile).
  - Typographie principale ample et fine en micro-capitales espacées (`font-weight: 300`, `letter-spacing: 0.16em`).
  - Fermeture automatique au clic sur un lien, à chaque changement de route (`NavigationEnd`) et à la touche `Échap` (`Escape`).
- **Structure Narration Home** :
  1. *Header Transparent*
  2. *Fullscreen Video Hero (100svh)*
  3. *Collection Editorial* (2 blocs d'exception)
  4. *Nos Signatures* (réutilisation stricte des `ProductCardComponent` existantes validées)
  5. *Brand Story Pleine Largeur* ("Le Savoir-Faire")
  6. *Univers Maison M* (composition asymétrique)
  7. *Footer Maison M*

> [!NOTE]
> En Phase 1, les pages Boutique, Fiche Produit, Panier et Checkout avaient été temporairement préservées. Elles ont fait l'objet de la refonte globale Phase 2 détaillée ci-dessous.

---

### 7.4 Storefront Phase 2 : Refonte Globale & Harmonisation Haute Maroquinerie

La Phase 2 achève la transformation du storefront client en étendant l'identité de marque **Maison M** à l'ensemble du parcours d'achat (Boutique, Fiche Produit, Panier, Checkout, Confirmation, Suivi de Commande, Contact) tout en conservant intacts les contrats d'API, les services métier et la base de données.

#### 1. Principes Fondamentaux de la Refonte
- **Élimination des artefacts "Template SaaS / Sakai"** :
  - Suppression intégrale des conteneurs "Card" arrondis (`rounded-2xl`) et des ombres portées (`box-shadow`).
  - Rayons de courbure réduits au minimum luxe : `0px` à `2px` (`--store-radius-xs: 2px`).
  - Séparateurs et bordures ultra-fins (1px) aux teintes minérales chaudes (`--store-border: #e5e0d8`).
  - Boutons d'action primaires en noir signature (`--store-primary: #181517`) au lieu des boutons d'application standard.
- **Typographie & Respiration** :
  - Titres de collections et d'en-têtes en `Playfair Display` avec micro-capitales espacées (`letter-spacing: 0.12em` à `0.16em`).
  - Informations de prix, références et descriptifs traités avec élégance éditoriale.
  - Grands espaces blancs (`whitespace`) laissant respirer la photographie produit.

#### 2. Détail par Écran du Storefront

##### A. Carte Produit (`ProductCardComponent`)
- **Format d'image** : Ratio éditorial 4:5 (`aspect-ratio: 4 / 5`), fond neutre chaud (`--store-surface-muted`), `object-fit: cover`.
- **Interactions** : Micro-zoom discret de l'image au survol (`scale(1.025)`).
- **Sobriété** : Suppression des bordures de carte, suppression des ombres. Seul le badge de rupture de stock est conservé en cas de stock nul.
- **Typographie** : Nom du produit sobre et prix au format monétaire tunisien (`0,000 DT`).

##### B. Boutique (`ShopComponent`)
- **En-tête éditorial** : Kicker "MAISON M", titre "LA COLLECTION", sous-titre invitant à la découverte des pièces d'artisanat.
- **Filtres & Catégories** : Navigation par liens texte minimalistes avec soulignement fin actif (sans pastilles ni pills de template).
- **Recherche** : Champ épuré avec ligne de séparation fine et icône de loupe discrète.
- **Grille** : Grille aérée à 4 colonnes sur desktop, 2 colonnes sur tablette, 1 colonne sur mobile.

##### C. Fiche Produit (`ProductDetailComponent` & `ProductGalleryComponent`)
- **Galerie** : Bandeau vertical de miniatures à gauche, vue principale généreuse sans bordure superflue, affichage élégant des images réelles ou d'une œuvre de remplacement soignée en cas d'absence d'image.
- **Volet d'information (Sticky)** : Fil d'Ariane minimaliste, titre noble, prix mis en valeur, sélecteur de quantité `- 1 +` respectant scrupuleusement la limite de stock disponible (`maxQuantity`).
- **CTA** : Bouton `AJOUTER AU PANIER` pleine largeur, noir obsidienne, avec état désactivé élégant en rupture de stock.
- **Accordéons de détails** : Sections dépliantes sobres (`DESCRIPTION`, `LIVRAISON & SERVICE`, `DÉTAILS & MATIÈRES`) avec séparateurs 1px.

##### D. Panier (`CartComponent`)
- **Tableau éditorial** : Suppression des cartes imbriquées au profit de séparateurs horizontaux discrets, miniature produit soignée, réglage de quantité minimaliste, suppression discrète.
- **Récapitulatif** : Panneau latéral sticky sobre, détail des montants (Sous-total, Livraison offerte), bouton d'action `COMMANDER` obsidienne.
- **État vide** : Expérience aérée invitant à explorer la collection via un bouton primaire minimaliste.

##### E. Commande & Confirmation (`CheckoutComponent`)
- **Formulaire actif** : Découpage en 2 volets clairs (8 colonnes pour les données personnelles et l'adresse de livraison, 4 colonnes pour le récapitulatif de commande sticky). Champs de formulaire avec bordure fine 1px, rayon 2px, focus subtil sans halo violet massif.
- **Confirmation de commande (Success)** : Suppression complète de la boîte d'alerte verte SaaS. Page de confirmation épurée avec référence `CMD-...`, badge de statut sobre `EN ATTENTE`, récapitulatif des pièces commandées et boutons d'action (`Suivre ma commande` et `Continuer mes achats`).

##### F. Suivi de Commande (`OrderTrackingComponent`)
- **Recherche** : Champ de recherche par téléphone épuré, bouton de recherche obsidienne.
- **Cartes de commande** : Conteneurs 1px sans ombre, badges de statut discrets (`PENDING`, `CONFIRMED`, `CANCELLED`), tiroir de détail dépliable affichant l'historique complet et les articles commandés.

##### G. Contact (`ContactComponent`)
- **Page Atelier & Conciergerie** : Agencement à 2 colonnes associant les coordonnées réelles de l'atelier Maison M (adresse, téléphone, horaires, email) et un formulaire de contact minimaliste avec retour visuel d'envoi.

##### H. Composants Partagés (`EmptyStateComponent`, `StatusBadgeComponent`, `PageHeaderComponent`)
- **EmptyState** : Suppression de la bordure pointillée 2px et du gros cercle violet au profit d'un conteneur transparent, d'une icône fine et d'une typographie serif.
- **StatusBadge** : Suppression des ombres portées et graisses 700 au profit de typographies légères avec micro-capitales espacées.
- **PageHeader** : Intégration de la police Display `Playfair Display` et de la typographie de luxe.

---

### 7.5 INTERNAL STOREFRONT PAGES (Règles Directrices Phase 2)

L'harmonisation de toutes les pages intérieures du storefront (Boutique, Fiche Produit, Panier, Checkout, Confirmation, Suivi de Commande, Contact) respecte scrupuleusement la charte d'élégance éditoriale Maison M :

1. **Editorial Layout & Spacing** :
   - Conteneur global centré avec une largeur éditoriale maximale (`max-width: 1360px`, padding responsive fluide `1.25rem` mobile, `2rem` tablette, `3rem` desktop).
   - En-tête fixe `header-solid` direct (fond ivoire/surface avec flou dynamique `backdrop-filter: blur(16px)` dès l'arrivée sur toute page intérieure).
   - Espace supérieur calibré (`padding-top: calc(var(--app-header-height) + 1rem)`) garantissant qu'aucun titre ou contenu n'est masqué sous l'en-tête fixe.
   - Respiration verticale généreuse (`margin-bottom: 3.5rem` à `5rem` sur les en-têtes, espacement de sections net sans marges arbitraires).

2. **Minimal Cards & Quiet Surfaces** :
   - Abandon complet des cards volumineuses de template SaaS (cartes blanches à fond opaque et grosses ombres portées).
   - Cartes presque invisibles : fond transparent ou contrasté délicatement avec la surface (`--storefront-surface`), zéro ombre portée artificielle (`box-shadow: none`).
   - Pour les listes (Panier, Suivi de commande), utilisation de lignes séparatrices ultra-fines au lieu d'une boîte autour de chaque item.

3. **Restrained Borders & Low Radius** :
   - Séparateurs et contours ultra-fins (1px) aux teintes minérales chaudes (`--storefront-border: rgba(33, 24, 32, 0.08)`, `--storefront-border-subtle: rgba(33, 24, 32, 0.04)`).
   - Rayons de courbure réduits au strict minimum luxe : `0px` à `2px` (`--store-radius-xs: 2px`).
   - Élimination des boutons pills arrondis, des inputs massifs arrondis et des badges de dashboard.

4. **Typography Hierarchy** :
   - **Display / Titres éditoriaux** : Police sérif de haute facture `Playfair Display` (`font-weight: 400`, `letter-spacing: 0.14em` à `0.18em`, micro-capitales espacées).
   - **Kickers / Eyebrows** : Or sobre (`--storefront-accent: #C6A15B`), `letter-spacing: 0.22em`, `font-weight: 500`.
   - **Prix** : Typographie élégante, fine (`font-weight: 500`), format monétaire tunisien strict à 3 décimales (`0,000 DT`).
   - **Body & Labels** : Sans-sérif raffinée (`Lato`), très lisible, graisses contenues (300 / 400 / 500), évitant le style gras bold logiciel.

5. **Product Imagery First** :
   - La photographie de la maroquinerie est au centre de l'expérience d'achat.
   - Format éditorial valorisant au ratio noble 4:5 (`aspect-ratio: 4 / 5`), `object-fit: cover`.
   - Micro-zoom fluide au survol (`scale(1.035)`), voile de découverte délicat ("DÉCOUVRIR").
   - Fiche produit : grande image dominante avec miniatures verticales élégantes, bascule instantanée sans requête réseau superflue.

6. **Luxury Forms & Interactions** :
   - Champs de saisie légers (bordure 1px sobre ou trait souligné minimaliste pour la recherche).
   - Anneau de focus discret en accent Maison M (`--storefront-accent`) sans halo violet/bleu SaaS invasif.
   - Boutons d'action principaux rectangulaires, fond noir signature (`--storefront-signature` / `#181517`), typographie majuscule épurée.
   - Sélecteur de quantité minimal `− 1 +` respectant scrupuleusement le stock disponible sans jamais dépasser `stockQuantity`.

7. **Bruit Visuel Réduit & Gestion Sémantique du Stock** :
   - Suppression du badge "EN STOCK" superflu (disponibilité implicite propre au luxe).
   - Pastille discrète uniquement en cas de "Rupture de stock temporaire".
   - Badges de suivi de commande restreints scrupuleusement aux 3 statuts réels du backend : `PENDING` ("En attente"), `CONFIRMED` ("Confirmée"), `CANCELLED` ("Annulée").

8. **Architecture de Tokens Storefront Unifiée** :
   - Fichier central `src/styles/theme/_tokens.scss` décliné en mappings complets dans `_light.scss` et `_dark.scss`.
   - Support natif et harmonieux du Dark Mode (surfaces sombres chaudes, zéro couleur hex hardcodée dans les composants).

---

## 8. Règle Absolue de Développement des Features

Pour toute future feature (Product, Order, Dashboard, Cart, Checkout, etc.) :

```scss
/* INTERDIT : Couleurs hardcodées */
.my-card {
    background-color: #FFFFFF;
    color: #4C1D45;
    border: 1px solid #E8E1E6;
}

/* OBLIGATOIRE : Utilisation des variables / tokens du Design System */
.my-card {
    background-color: var(--app-surface);
    color: var(--app-primary);
    border: 1px solid var(--app-border);
}
```

---

## 9. MAISON M ADMIN DESIGN SYSTEM

Le back-office Maison M adopte l'identité visuelle **Luxury Admin Console**. Tout en appartenant à l'univers Maison M, l'Admin se distingue du Storefront client : il privilégie l'efficacité opérationnelle, la densité d'information, la lisibilité et la sobriété professionnelle, évitant le sensationnalisme éditorial et les templates SaaS génériques.

### 9.1 Séparation des Espaces
- **Storefront Client** : Editorial, Fashion Luxury, Media First, haute respiration (6rem-10rem), typographie narrative, background ivoire.
- **Admin Console** : Back-office retail de luxe, épuré, structuré, sidebar aubergine sombre fixe, surfaces de travail blanches denses et lumineuses, typographie fonctionnelle précise (500/600).

### 9.2 Palette & Tokens Sémantiques Admin

| Token CSS | Valeur Hex / RGBA | Rôle & Usage |
| :--- | :--- | :--- |
| `--admin-sidebar` | `#24121F` | Fond de la navigation latérale fixe (aubergine très sombre) |
| `--admin-sidebar-secondary` | `#32182C` | Surface secondaire de la sidebar |
| `--admin-sidebar-hover` | `rgba(255, 255, 255, 0.05)` | État survolé des liens de navigation |
| `--admin-sidebar-active` | `rgba(255, 255, 255, 0.08)` | Fond de l'élément de menu actif |
| `--admin-brand` | `#4C1D45` | Aubergine signature Maison M (boutons principaux, focus) |
| `--admin-brand-hover` | `#632A59` | État hover des actions primaires |
| `--admin-brand-soft` | `#F2EBF0` | Fond d'accentuation aubergine très doux |
| `--admin-accent` | `#C6A15B` | Or / Champagne (utilisé avec parcimonie : indicateurs, badges) |
| `--admin-accent-soft` | `rgba(198, 161, 91, 0.15)`| Fond léger de l'or |
| `--admin-bg` | `#F7F5F3` | Fond d'écran général de la console admin |
| `--admin-surface` | `#FFFFFF` | Surfaces de contenu (cartes, tableaux, modales) |
| `--admin-surface-muted` | `#F1EEEC` | Fonds de survol des tableaux et contrôles secondaires |
| `--admin-text` | `#211820` | Texte principal lisible (noir chaud) |
| `--admin-text-muted` | `#746B72` | Texte secondaire, sous-titres, libellés |
| `--admin-border` | `#E5DFE2` | Bordures fines ultra-discrètes (1px) |
| `--admin-success` | `#15803D` | Succès accessible (texte vert sobre) |
| `--admin-warning` | `#B45309` | Avertissement accessible (texte ambre sobre) |
| `--admin-danger` | `#B91C1C` | Danger / Rupture / Erreur (texte rouge sobre) |
| `--admin-info` | `#1D4ED8` | Information accessible (texte bleu sobre) |

### 9.3 Sidebar (Navigation Latérale)
- **Largeur fixe desktop** : `260px` de haut en bas (`100vh`), fond aubergine profond (`#24121F`).
- **En-tête de marque** : Logo textuel sérif `MAISON M` en blanc pur avec sous-titre `ADMINISTRATION` en lettres espacées or (`#C6A15B`).
- **Groupes de rubriques** : Petits libellés (`GÉNÉRAL`, `CATALOGUE`, `VENTES`, `ADMINISTRATION`), `font-size: 11px`, `letter-spacing: 0.15em`, uppercase, opacité `0.42`.
- **Items de navigation** :
  - Inactif : texte blanc translucide (`rgba(255, 255, 255, 0.75)`), icône discrète.
  - Survol : micro-fond translucide (`rgba(255, 255, 255, 0.05)`).
  - Actif : indicateur vertical or champagne de 3px sur le bord gauche, fond subtil (`rgba(255, 255, 255, 0.08)`), texte blanc pur.
  - Zéro carte volumineuse, zéro bouton pill saturé.

### 9.4 Topbar
- **Fond** : Blanc pur (`#FFFFFF`), bordure inférieure ultra-fine (`1px solid #E5DFE2`), hauteur `4rem` (64px).
- **Gauche** : Bouton hamburger de bascule (drawer mobile ou repli desktop), fil d'Ariane contextuel (`Back-Office / Maison M`).
- **Droite** : Bascule mode clair/sombre, pilule profil administrateur avec avatar initial, nom dynamique issu du token JWT, libellé `Administrateur`, et bouton déconnexion.

### 9.5 Page Headers
- Typographie précise : titre de page en `font-weight: 600` (`1.35rem`), sous-titre explicatif en `var(--admin-text-muted)` (`0.825rem`).
- Espace blanc généreux : suppression de tout bandeau coloré massif ou conteneur card autour des titres.
- Actions alignées à droite : bouton primaire `+ Nouveau Produit`, `+ Nouvelle Catégorie` logé dans le slot d'action.

### 9.6 Boutons & Actions
- **Primary** : Fond aubergine (`#4C1D45`), survol (`#632A59`), texte blanc, rayon `6px`.
- **Secondary / Outlined** : Fond blanc, bordure `1px solid #E5DFE2`, texte sombre, survol doux.
- **Actions de tableau** : Boutons icônes discrets (`2.25rem`), neutres au repos, coloration spécifique douce uniquement au survol.

### 9.7 Data Tables (Tableaux de Données)
- **Header** : Fond clair neutre (`#F7F5F3`), texte secondaire atténué (`#746B72`), `font-weight: 500`, majuscules légères, bordure inférieure fine. **Suppression définitive des gradients aubergine saturés**.
- **Lignes** : Fond blanc, séparateur horizontal 1px subtil, survol doux (`#F1EEEC`), suppression des effets d'agrandissement ou ombres internes.
- **Barre d'outils intégrée** : Conteneur unique unifié intégrant champ de recherche sobre et sélecteurs de filtre compacts.

### 9.8 Formulaires & Modales (Dialogs)
- **Disposition** : Grille 2 colonnes maximum sur desktop, largeur confortable (`600px` max), étiquette au-dessus du champ.
- **Champs** : Bordure discrète 1px (`#E5DFE2`), anneau de focus aubergine fin sans halo SaaS, messages d'erreur textuels précis.
- **Modales PrimeNG** : En-tête blanc sobre sans bandeau aubergine, titre 600, bouton fermeture discret, pied de modale avec boutons `Annuler` et `Enregistrer` alignés à droite.
- **Règle métier du Stock en édition** : Le champ stock est éditable uniquement à la création du produit. En modification, le champ est verrouillé avec indication claire invitant à passer par la Gestion du Stock.

### 9.9 Badges de Statut & KPI Cards
- **Cartes KPI (Dashboard & Stock)** : Fond blanc `#FFFFFF`, bordure fine 1px, typographie sobre, pastille d'icône avec teinte sémantique très douce. Élimination complète des cartes entièrement teintées de vert/rouge/jaune vif.
- **Badges de statut** : Petites pastilles sobres (`font-weight: 500`, `font-size: 0.72rem`) avec fond sémantique léger (`#ECFDF5`, `#FEF2F2`, `#FFFBEB`) et texte sémantique contrasté accessible.
- **Statuts réels supportés** : `PENDING` ("En attente"), `CONFIRMED` ("Confirmée"), `CANCELLED` ("Annulée").
- **Traçabilité des Mouvements de Stock** : `INITIAL`, `IN`, `OUT`, `ADJUSTMENT`.
- **Comptage des Articles Commande** : La colonne "Articles" restitue la somme mathématique réelle des quantités commandées (`SUM(item.quantity)`).

### 9.10 Responsive & Navigation Mobile
- **Desktop (≥ 992px)** : Sidebar fixe 260px, topbar décalée à 260px, contenu centré aéré.
- **Tablette / Mobile (< 992px)** : Sidebar repliée hors écran (`translateX(-100%)`), topbar pleine largeur, drawer fluide déclenché par le menu hamburger avec voile d'occultation (`layout-mask`).
- **Tableaux** : Défilement horizontal fluide préservant l'intégrité de toutes les colonnes métier critiques.

