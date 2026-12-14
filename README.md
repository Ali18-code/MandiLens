# MandiLens — Pakistan's Smart Agricultural Market Intelligence Platform

> **Know the Market. Maximize Your Profit.**

MandiLens is a full-stack web application built for Pakistan that helps farmers compare mandi crop prices across provinces, calculate estimated net proceeds after transport, commission, loading, and packaging costs, track 1-year historical price trends, receive smart price alerts and live weather transport advisories, and connect directly with produce buyers through structured offers.

---

## Problem Statement

A farmer's actual earnings depend on far more than the headline price quoted at a mandi. Distance, transport charges, commission (`arhat`), loading/unloading, packaging, crop grade, sale-unit differences (`kg` vs `40 kg maund` vs `50 kg bag`), weather risks, and data freshness can turn a higher distant quote into a lower net return than a nearby market. MandiLens brings structured market prices, deterministic net-profit comparison, and direct farmer–buyer negotiations into one transparent platform.

---

## Core Features

- **Role-Based Access Control (RBAC) & Account Security:**
  - Server-enforced JWT authentication (access + refresh tokens), role/ownership guards for **Farmer**, **Buyer**, **Market Reporter**, and **Administrator**, live frontend validation, **Change Password**, **Forgot / Reset Password** (hashed 6-digit code, 15-minute expiry), privacy-controlled phone visibility, rate limiting, and security headers middleware.
- **Nationwide Crop & Mandi Directory (75 GPS-Mapped Mandis):**
  - 13 Pakistani crops (English + Urdu names, configurable `kg`, `40 kg maund`, `50 kg bag`, and `tonne` factors) and **75 active district mandis** across **Punjab (35), Sindh (15), Khyber Pakhtunkhwa (12), Balochistan (8), Islamabad (1), Gilgit-Baltistan (2), and Azad Jammu & Kashmir (2)**.
  - Interactive **Leaflet** live map with automatic Day (`CartoDB Voyager`) / Night (`CartoDB DarkMatter`) tiles, province/region cascading filters, live price pins, smooth fly-to selection, and transparent coverage badges (`Live Rates` vs `Directory`).
- **Real Pakistan Market Price Intelligence & Smart Price Alerts:**
  - Automated daily sync (`AUTO_SYNC_WFP_ENABLED=true`, every 24h) from the official open **UN WFP / HDX Pakistan Food Prices** dataset (1 full year of real verified observations across Karachi, Lahore, Multan, Peshawar, and Quetta).
  - Market Reporter submission workflow (auto-flags >40% unusual price swings for admin review), Admin **Price Verification** queue with `audit_logs`, paginated market prices API + UI, and **Admin Daily Bulletin CSV Import** (e.g. AMIS Punjab daily rates).
  - **Smart Price Alerts:** Users set above/below target price alerts (`PKR/maund` or `PKR/kg`) evaluated automatically on verified submissions, WFP syncs, and CSV imports.
- **Smart Selling Decision Engine (Profit Engine) & Live Weather Advisory:**
  - Deterministic unit normalization (never compares `PKR/kg` directly with `PKR/maund`), configurable Maund kg convention, editable selling costs, unknown-transport warnings (never silently treated as zero), Haversine road-distance estimates across all 75 cities, ranked net proceeds with explanations, secondary suitability score, Recharts visual comparison, **WhatsApp Share**, **Printable PDF Profit Sheet**, **Open-Meteo Live Weather & Transport Advisory**, and **MySQL-synced Saved Comparisons**.
- **Direct Farmer–Buyer Marketplace & Atomic Offers:**
  - Farmers create, edit, pause, resume, and close crop listings with up to **3 produce photo uploads** (JPEG/PNG/WebP).
  - Buyers filter listings, save searches to MySQL, and submit/withdraw/counter offers (`submitted`, `countered`, `accepted`, `rejected`, `withdrawn`, `expired`) with full `offer_events` audit history and **WhatsApp deal handoff** on accepted offers.
  - Offer acceptance executes inside a MySQL transaction with `SELECT ... FOR UPDATE` row locking to prevent concurrent overselling.
- **Analytics, Bilingual Urdu RTL, Day/Night Mode & PWA:**
  - Interactive **Recharts** 1-year multi-city trends (Particular Day, Particular Week, Multi-Month/Custom Range, Period-over-Period % change badges, CSV export), live verified **Market Ticker**, **`Ctrl+K` Command Palette** with **Urdu/English Web Speech Voice Search**, full **EN | اردو** bilingual interface with logical RTL alignment, Day/Night theme, shimmer skeletons, React Error Boundary, toast notifications, route-level lazy code-splitting, and **PWA** installable manifest + offline Service Worker.

---

## User Roles

| Role | Capabilities | Restrictions |
| --- | --- | --- |
| **Farmer** | Manage profile, compare mandis, calculate net proceeds, create/edit listings with produce photos, accept/counter/reject offers, set price alerts | Cannot edit market prices or other farmers' listings |
| **Buyer** | Manage buyer profile, search & save listing filters, submit/withdraw offers, respond to counter-offers, set price alerts | Cannot accept own offer on a farmer's behalf |
| **Market Reporter** | Submit dated price observations with source & unit, track verification status | Cannot publish verified prices directly or overwrite approved history |
| **Admin** | Manage users/roles/verification, crops/units, mandis, price verification, WFP sync, CSV import, system health, KPI overview & audit logs | Sensitive actions are recorded in `audit_logs` |

---

## Technology Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, Recharts, Leaflet, `lucide-react`
- **Backend:** NestJS 11, TypeScript, TypeORM, `@nestjs/jwt`, `@nestjs/throttler`, `multer`, `bcryptjs`, `class-validator`
- **Database:** MySQL 8.0 (`mysql2`, InnoDB, `utf8mb4`, `DECIMAL` financial/quantity columns, 10 explicit TypeORM migrations with `synchronize: false`)
- **Deployment & Docs:** Docker & `docker-compose`, Nginx SPA reverse proxy, OpenAPI 3.0 interactive docs (`/api/v1/docs`)

---

## Architecture

```text
React + Vite UI (PWA, Bilingual EN/UR RTL, Leaflet Map, Recharts, Ctrl+K)
        │  REST JSON (/api/v1) + Static Uploads (/uploads)
        ▼
NestJS API (SecurityHeaders → ValidationPipe → ThrottlerGuard → JwtAuthGuard → RolesGuard)
        │  Domain Services (auth, users, crops, mandis, market-prices, price-alerts,
        │                   profit-engine, weather, listings, offers, notifications, reports, docs)
        ▼
TypeORM Repositories & Transactions (SELECT ... FOR UPDATE)
        │
        ▼
MySQL 8.0 (10 versioned migrations)
```

---

## Quick Start (Local Development)

### 1. Database Setup (MySQL 8.0)
Ensure MySQL 8.0 is running locally, then create the database:
```sql
CREATE DATABASE IF NOT EXISTS mandilens CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Environment Variables
Copy `backend/.env.example` to `backend/.env` (never commit `.env` to Git):
```env
NODE_ENV=development
PORT=3000
CORS_ORIGIN=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=mandilens
DB_LOGGING=false

JWT_ACCESS_SECRET=replace_with_strong_access_secret_min_32_chars
JWT_REFRESH_SECRET=replace_with_strong_refresh_secret_min_32_chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

AUTO_SYNC_WFP_ENABLED=true
AUTO_SYNC_INTERVAL_HOURS=24
```

Optional frontend override (`frontend/.env.example`):
```env
VITE_API_BASE_URL=/api/v1
```

### 3. Install, Migrate & Seed
```powershell
npm install --prefix backend
npm install --prefix frontend

# Run all 10 versioned MySQL migrations (includes all 75 Pakistan district mandis)
npm run migration:run --prefix backend

# Seed demo accounts, 13 Pakistani crops/units, and baseline inter-city routes
npm run seed --prefix backend
```

### 4. Run Backend & Frontend
```powershell
# Terminal 1 — NestJS API (http://localhost:3000/api/v1 | Docs: http://localhost:3000/api/v1/docs)
npm run start:dev --prefix backend

# Terminal 2 — React + Vite UI (http://localhost:5173)
npm run dev --prefix frontend
```

---

## Quick Start (Docker Compose)

```powershell
docker compose up --build -d
```
- Frontend UI: `http://localhost:5173`
- Backend API: `http://localhost:3000/api/v1`
- OpenAPI 3.0 Docs: `http://localhost:3000/api/v1/docs`

---

## Real Pakistan Market Data Sync

Sign in as Admin at `http://localhost:5173/login`, open **Admin → Price Verification**, and click **Sync Real Pakistan Data (WFP/HDX)** (or call `POST /api/v1/admin/market-prices/sync-wfp`). Once running, the backend checks UN WFP / HDX automatically every 24 hours. Daily local mandi bulletins (e.g., AMIS Punjab) can also be imported via **Admin → Import Daily CSV**.

---

## API Documentation (`/api/v1`)

Interactive OpenAPI 3.0 Explorer: `GET /api/v1/docs` (`GET /api/v1/docs/openapi.json`)

- **Health & Docs:** `GET /health`, `GET /docs`, `GET /docs/openapi.json`
- **Auth & Security:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `PATCH /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Users & Saved Items:** `GET /users/me`, `PATCH /users/me`, `GET/POST /users/saved-items`, `DELETE /users/saved-items/:id`, `GET /admin/users`, `PATCH /admin/users/:id/status`
- **Catalog:** `GET /crops`, `GET/POST /admin/crops`, `PATCH /admin/crops/:id`, `POST /admin/crops/:id/units`, `PATCH /admin/crops/:cropId/units/:unitId`, `GET /mandis`, `GET/POST /admin/mandis`, `PATCH /admin/mandis/:id`
- **Price Intelligence & Alerts:** `GET /market-prices` (paginated), `GET /market-prices/history`, `GET/POST /reporter/market-prices`, `GET /admin/market-prices`, `PATCH /admin/market-prices/:id/review`, `GET /admin/market-prices/sync-status`, `POST /admin/market-prices/sync-wfp`, `POST /admin/market-prices/import-csv`, `GET/POST /price-alerts`, `PATCH /price-alerts/:id/toggle`, `DELETE /price-alerts/:id`
- **Profit Engine & Weather:** `GET /profit-engine/units`, `POST /profit-engine/estimate-costs`, `POST /profit-engine/compare`, `GET /weather`
- **Marketplace & Offers:** `GET /listings`, `GET /listings/my`, `POST /listings`, `POST /listings/upload-photo`, `GET /listings/:id`, `PATCH /listings/:id`, `PATCH /listings/:id/status`, `POST /listings/:id/offers`, `GET /offers/my`, `PATCH /offers/:id/respond`
- **Notifications & Reports:** `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `GET /admin/reports/overview`, `GET /reports/farmer-summary`

---

## Test & Verification Commands

```powershell
# Unit tests (unit conversion, net proceeds, ranking/ties, freshness, offer rules)
npm test --prefix backend

# Integration tests (requires NestJS backend running on http://127.0.0.1:3000)
npm run test:integration --prefix backend

# Production typecheck & builds
npm run build --prefix backend
npm run build --prefix frontend
```

---

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@mandilens.demo` | `Admin1234!` |
| **Market Reporter** | `reporter@mandilens.demo` | `Reporter1234!` |
| **Farmer** | `farmer@mandilens.demo` | `Farmer1234!` |
| **Buyer** | `buyer@mandilens.demo` | `Buyer1234!` |

---

## Known Limitations & Responsible Claims

- **Estimates Only:** Profit engine outputs are *estimated net proceeds*, not guaranteed selling prices or financial advice. Actual mandi auction rates, commissions, and freight charges can change before sale.
- **Data Coverage & Freshness:** All 75 Pakistani district mandis are GPS-mapped in the directory; live automated UN WFP / HDX observations cover the 5 major provincial hubs on a monthly cycle, while same-day wholesale updates for district mandis are supported via verified Market Reporters and Admin Daily CSV Bulletin imports.
- **Out of Scope for v1:** Online payments/escrow, automated crop disease/price-forecasting AI, live GPS truck tracking, and native mobile apps.
