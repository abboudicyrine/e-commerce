# E-Commerce

Plateforme e-commerce modulaire composée d'une API backend Spring Boot et de deux applications frontend Angular (administration et storefront client).

---

## Applications

* **`back-end`** : API REST Spring Boot (`back-end/ecommerce-api`)
* **`front-end-admin`** : Back-office Angular (`front-end-admin`)
* **`front-end-client`** : Storefront client Angular (`front-end-client`)

---

## Stack

### Backend :
* Java 21
* Spring Boot
* PostgreSQL

### Frontend :
* Angular
* PrimeNG
* Sakai
* SCSS

---

## Prerequisites

* Java 21
* Node.js
* npm
* PostgreSQL

---

## Backend Start

Démarrage de l'API backend :

```bash
cd back-end/ecommerce-api

# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```

L'API démarre par défaut sur `http://localhost:8080`.

---

## Admin Start

Démarrage du front-end admin :

```bash
cd front-end-admin
npm install
npm start
```

Accessible par défaut sur : `http://localhost:4200`

---

## Client Start

Démarrage du front-end client :

```bash
cd front-end-client
npm install
npm start
```

Accessible par défaut sur : `http://localhost:4200` *(ou sur un port alternatif si l'admin tourne simultanément : `npm start -- --port 4201`)*

---

## Build

Commandes de compilation des 3 projets :

```bash
# Backend :
cd back-end/ecommerce-api
# Windows
.\mvnw.cmd clean package -DskipTests
# Linux / macOS
./mvnw clean package -DskipTests

# Admin :
cd ../../front-end-admin
npm run build

# Client :
cd ../front-end-client
npm run build
```

---

## Documentation

* [PROJECT_STATUS.md](PROJECT_STATUS.md) → état actuel du développement
* [ARCHITECTURE.md](ARCHITECTURE.md) → architecture et décisions techniques
