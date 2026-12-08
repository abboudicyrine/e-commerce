# Maison M — E-Commerce Platform

A modern full-stack e-commerce application designed for fashion accessories and leather goods, featuring a customer storefront, an administration dashboard, and a centralized REST API.

## Features

### Customer Storefront
- Product catalog, search and category filtering.
- Product details with image galleries.
- Persistent shopping cart.
- Guest checkout without account creation.
- Order tracking.
- Contact and complaint management.
- Responsive design.

### Administration Dashboard
- Secure administrator authentication.
- Product and category management.
- Order management and printable order documents.
- Inventory management and stock movement history.
- Sales statistics and interactive dashboards.
- Order notifications.
- Customer message management.

## Technologies

**Backend:** Java 21, Spring Boot 4, Spring Security, JWT, Spring Data JPA, Hibernate.

**Frontend:** Angular 21, TypeScript, Angular Signals, PrimeNG 21, Tailwind CSS 4, RxJS, Chart.js.

**Database:** PostgreSQL.

**Testing:** JUnit, Mockito, MockMvc.

## Technical Highlights

- Modular architecture (Package-by-Feature).
- RESTful API with 43 endpoints.
- Angular Standalone Components and Zoneless architecture.
- JWT authentication and BCrypt password hashing.
- Transactional inventory management.
- Centralized exception handling and data validation.
- 224 backend test methods.

## Project Structure

- `back-end/ecommerce-api` — Backend REST API.
- `front-end-admin` — Administration dashboard.
- `front-end-client` — Customer storefront.

## Project Status

Full-stack portfolio project under continuous improvement.
