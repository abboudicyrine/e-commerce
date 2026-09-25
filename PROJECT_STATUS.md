# E-Commerce Project Status

**Current Phase:** Transition from Architecture Foundations to Admin Authentication  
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

### `front-end-client` — DONE (Architecture & Shells)
* Standalone components, Zoneless (`provideZonelessChangeDetection`), Signals.
* Clean folder organization: `core/`, `layout/`, `shared/`, `features/`.
* Strict component separation: every component has dedicated `.ts`, `.html`, and `.scss` files (0 inline templates/styles).
* Initial shells created: `catalog/product-list`, `catalog/product-detail`, `cart`, `checkout`.
* Build verified: `dist/sakai-ng` compiled cleanly with 0 errors and 0 warnings.

---

## 10. Current Roadmap

### DONE
- Backend Common (exceptions, responses, file storage)
- Category backend
- Product backend
- ProductImage backend
- Stock simple
- Order / OrderItem
- Archi architecture front-end-admin
- Archi architecture front-end-client

### NEXT
- Auth Admin backend + frontend

### THEN
- Category Admin UI
- Product Admin UI
- ProductImage Admin UI
- Stock Admin UI
- Catalogue Client
- Product Detail Client
- Cart
- Orders Admin
- Dashboard
- Admin management
- Contact / Mail

*(No artificial deadlines or arbitrary dates)*

---

## 11. Documentation Update Rule

À partir de maintenant, **après chaque feature ou modification importante** :

1. **Exécuter les tests/builds concernés** (backend `./mvnw test`, frontend `npm run build`).
2. **Vérifier que la feature fonctionne réellement** (comportement fonctionnel, code sans régression).
3. **Mettre à jour `PROJECT_STATUS.md`** (état d'avancement, modules `DONE`, points d'attention).
4. **Mettre à jour `ARCHITECTURE.md`** uniquement si une décision architecturale change.
5. **Mettre à jour `README.md`** uniquement si l'installation, le démarrage ou la structure globale change.

> **IMPORTANT :**  
> Ne jamais marquer une feature `DONE` avant la validation effective des tests/builds.  
> `PROJECT_STATUS.md` doit refléter l'état réel et vérifié du repository.
