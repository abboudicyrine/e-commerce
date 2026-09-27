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

L'identité visuelle de la marque repose sur un univers **luxe sobre, premium et chaleureux** :
- **Aubergine (#4C1D45)** comme couleur maîtresse structurante : profonde, moderne et distinctive.
- **Or / Gold (#C6A15B)** comme couleur d'accent raffinée, utilisée avec parcimonie pour souligner l'excellence sans saturer l'interface.
- **Fonds chauds (#FAF9F7)** et **Surfaces nettes (#FFFFFF)** pour offrir une lisibilité optimale et une sensation d'élégance éditoriale.
- **Thème sombre harmonisé** : des fonds chauds teintés aubergine (`#141113`) et surfaces profondes (`#1E191D`), maintenant l'aubergine illuminée (`#9D5390`) et l'or (`#D4B473`) au cœur de la marque.

---

## 2. Palette de Couleurs & Rôles

### 2.1 Couleurs de Marque (Brand)

| Rôle | Variable SCSS | CSS Custom Property | Valeur HEX / RGBA | Utilisation |
| :--- | :--- | :--- | :--- | :--- |
| **Primary (Aubergine)** | `$primary` | `--app-primary` | `#4C1D45` | Actions principales, liens actifs, header de table, logo, focus |
| **Primary Hover** | `$primary-hover` | `--app-primary-hover` | `#632A59` | États de survol des boutons primaires et interactions |
| **Primary Soft** | `$primary-soft` | `--app-primary-soft` | `#EADDE7` | Sélections légères, survols de lignes, badges primaires, pills |
| **Accent (Gold)** | `$accent` | `--app-accent` | `#C6A15B` | Détails premium, indicateur d'élément actif de menu, éléments clés |
| **Accent Soft** | `$accent-soft` | `--app-accent-soft` | `#E8D7AE` | Arrière-plans d'accent discrets, surlignages, tags d'accent |

> [!WARNING]
> Le Gold (`#C6A15B`) ne doit **PAS** devenir la couleur principale des boutons. La couleur primaire d'action reste l'Aubergine.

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

### 7.2 front-end-client (Storefront / Luxury Minimal Layout)
- **Architecture Shell Client** : Structure tripartite `AppLayoutComponent` (`StoreHeaderComponent`, `<main class="store-layout-content app-container">`, `StoreFooterComponent`).
- **Conteneur Global Unique (`.app-container`)** :
  - `width: 100%`, `max-width: 1280px`, `margin-inline: auto`.
  - Padding responsive : `1.25rem` (mobile), `2rem` (tablette), `2.5rem` (desktop).
  - Source unique de largeur partagée par Boutique, Fiche Produit, Panier et Checkout.
- **Header & Navigation Desktop** :
  - `position: sticky; top: 0; z-index: 1000;` avec hauteur adaptative (`4.25rem` au repos, `3.75rem` au défilement `.header-scrolled`).
  - Wordmark typographique haut de gamme `E · SHOP` avec séparateur or `·` (`--app-accent`) et sous-titre éditorial en micro-capitales espacées.
  - Liens de navigation avec état actif subtil : texte aubergine (`--app-primary`) + soulignement or animé 2px (`--app-accent`).
  - Actions d'en-tête épurées : bouton bascule de thème (`sun`/`moon`) et icône panier sans logique fictive.
- **Header & Drawer Mobile** :
  - Structure mobile : Bouton menu hamburger à gauche, Wordmark au centre, actions (thème et panier) à droite.
  - Tiroir latéral PrimeNG `p-drawer` avec en-tête de marque, fermeture automatique au clic et lors de chaque navigation (`NavigationEnd`).
- **Cartes Produits (`.product-card`)** :
  - Image dominante au ratio carré équilibré `1:1`, sans déformation (`object-fit: cover`), zoom subtil au survol.
  - Suppression de la surcharge visuelle : aucun badge superflu en cas de disponibilité ; affichage sobre d'une pastille discrète uniquement en cas de rupture de stock.
  - Eyebrow de catégorie en or sobre (`--app-accent`), titre épuré et prix proéminent en aubergine (`--app-primary`).
- **Pied de Page (`StoreFooterComponent`)** :
  - Grille sobre à 3 colonnes : Vision de marque, Navigation vers les routes existantes réelles (zéro lien mort), et engagements de service concrets (livraison, commande directe sans compte, authenticité).
- **Mode Sombre Natif** : Mappings stricts des variables CSS sans aucune couleur hardcodée.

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
