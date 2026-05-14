# Hajj Transportation Management System
## Technical Report

---

### System Architect / Lead Developer

> **Khalid Sulaimani** — Full Stack Developer & Full Stack Robotic Engineer

---

*Report Date: April 27, 2026*
*System Version: 0.1.0*
*Classification: Internal Technical Documentation*

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Technology Stack](#2-technology-stack)
3. [System Architecture](#3-system-architecture)
4. [Database Schema](#4-database-schema)
5. [Core Workflows](#5-core-workflows)
6. [Security & Authentication](#6-security--authentication)
7. [Infrastructure & Deployment](#7-infrastructure--deployment)

---

## 1. Executive Summary

The **Hajj Transportation Management System** is a purpose-built, production-grade web application designed to digitize and supervise the ground transportation operations during the annual Hajj pilgrimage season. Managing the movement of hundreds of thousands of pilgrims across Makkah, Mina, Muzdalifah, and Arafat represents one of the most complex logistical challenges in the world. This system addresses that challenge directly.

### Business Value

| Challenge | System Response |
|---|---|
| Unverifiable trip completion | Timestamped, GPS-tagged photo evidence for every boarding and arrival event |
| No real-time trip visibility | Live status tracking (Draft → Boarding → In Transit → Arrived) visible to supervisors |
| Guide accountability gaps | Each trip is cryptographically bound to a named, authenticated guide account |
| Poor network conditions in field | Offline-first architecture with automatic background sync when connectivity is restored |
| Photo fraud risk | Perceptual hash comparison rejects identical boarding/arrival photos |
| Supervisor workload | Centralized Admin Dashboard with filtering by date, status, and guide |

### Target Users

- **Field Guides (مرشدون):** Hajj transportation supervisors who accompany buses and log boarding/arrival events via mobile.
- **System Administrators (مشرفون):** Operations managers who monitor all trip activity, manage guide accounts, and audit records.

---

## 2. Technology Stack

### Frontend

| Technology | Version | Role |
|---|---|---|
| **Next.js** | 16.2.4 | Full-stack React framework (App Router, Turbopack) |
| **React** | 19.2.4 | UI rendering |
| **Tailwind CSS** | v4 | Utility-first styling (no config file required) |
| **Leaflet / React-Leaflet** | 1.9.4 / 5.0.0 | Interactive GPS maps in trip detail views |
| **next-intl** | 4.9.1 | Internationalization (Arabic RTL support) |
| **browser-image-compression** | 2.0.2 | Client-side photo compression before upload |

### Backend (API Layer)

| Technology | Version | Role |
|---|---|---|
| **Next.js API Routes** | 16.2.4 | Serverless REST endpoints (co-located with frontend) |
| **Prisma ORM** | 7.8.0 | Type-safe database access layer |
| **@prisma/adapter-pg** | 7.8.0 | Native PostgreSQL driver adapter |
| **jose** | 6.2.2 | JWT signing and verification (HS256) |
| **bcryptjs** | 3.0.3 | Password hashing (cost factor 12) |

### Database & Storage

| Technology | Role |
|---|---|
| **PostgreSQL (via Supabase)** | Primary relational database, hosted on `aws-1-eu-central-1` |
| **Supabase Storage** | Object storage for boarding and arrival photos (bucket: `trips-photos`) |
| **PgBouncer (Supabase)** | Connection pooling on port 6543 for serverless environments |

### PWA & Offline

| Technology | Role |
|---|---|
| **next-pwa** | Service worker generation for offline caching |
| **idb** | IndexedDB wrapper for offline draft storage and sync queue |
| **uuid v4** | Offline-safe unique reference ID generation for idempotent trip creation |

### Development & Tooling

| Technology | Role |
|---|---|
| **TypeScript** | Strict type safety across all layers |
| **tsx** | Direct TypeScript execution for Prisma seed scripts |
| **ESLint** | Code quality enforcement |
| **Vercel** | CI/CD and production hosting |

---

## 3. System Architecture

### High-Level Diagram

```
┌─────────────────────────────────────────────────────┐
│                    CLIENT LAYER                      │
│                                                     │
│  ┌─────────────────┐      ┌─────────────────────┐  │
│  │  Mobile Guide   │      │   Admin Dashboard   │  │
│  │  PWA (RTL)      │      │   (Desktop Browser) │  │
│  │                 │      │                     │  │
│  │ - Trip Logging  │      │ - Guide Management  │  │
│  │ - Camera Capture│      │ - Trip Audit View   │  │
│  │ - GPS Capture   │      │ - Status Filtering  │  │
│  │ - Offline Queue │      │ - GPS Map View      │  │
│  └────────┬────────┘      └──────────┬──────────┘  │
└───────────┼───────────────────────────┼─────────────┘
            │  HTTPS (Cookies + JSON)   │
            ▼                           ▼
┌─────────────────────────────────────────────────────┐
│              NEXT.JS APP ROUTER (Vercel)             │
│                                                     │
│  ┌────────────────────┐  ┌──────────────────────┐  │
│  │   Server Layout    │  │    Middleware.ts      │  │
│  │   (SSR Auth Check) │  │  (JWT Route Guard)    │  │
│  └────────────────────┘  └──────────────────────┘  │
│                                                     │
│  API Routes:                                        │
│  POST /api/auth/login         (guide login)         │
│  GET  /api/auth/me            (session check)       │
│  POST /api/trips              (create trip)         │
│  GET  /api/trips/active       (resume check)        │
│  PATCH /api/trips/:id/status  (arrival update)      │
│  POST /api/uploads/local      (photo upload)        │
│  GET  /api/admin/trips        (admin trip list)     │
│  PATCH /api/admin/guides/:id  (toggle active/pwd)   │
└──────────────┬────────────────────────┬─────────────┘
               │                        │
               ▼                        ▼
┌──────────────────────┐   ┌────────────────────────┐
│  SUPABASE POSTGRESQL │   │   SUPABASE STORAGE     │
│                      │   │                        │
│  Tables:             │   │  Bucket: trips-photos  │
│  - admins            │   │  - boarding photos     │
│  - guides            │   │  - arrival photos      │
│  - trip_logs         │   │  Public CDN URLs       │
│                      │   │                        │
│  Pooler: PgBouncer   │   └────────────────────────┘
│  Port: 6543          │
└──────────────────────┘
```

### Request Flow — Guide Photo Upload

```
Guide Phone                 Next.js API              Supabase Storage
    │                           │                          │
    │── POST /api/uploads/local ──▶                        │
    │   (multipart FormData)    │                          │
    │                           │── Validate type/size     │
    │                           │── Generate unique name   │
    │                           │── upload(buffer) ───────▶│
    │                           │◀─ { publicUrl } ─────────│
    │◀─── { url: "https://..." } ─                         │
    │                           │                          │
    │── POST /api/trips ────────▶                          │
    │   { boarding_photo_url }  │── prisma.tripLog.create  │
    │◀─── { id: "uuid" } ───────│                          │
```

### Offline Resilience Architecture

When a guide has no network connectivity:
1. Trip data is saved to **IndexedDB** (`draft_trips` store) with a locally-generated UUID (`offline_ref_id`).
2. A sync operation is enqueued in the **IndexedDB** `sync_queue` store.
3. `useSyncQueue` hook monitors connectivity. When back online, it drains the queue with exponential backoff (2s → 5s → 10s, max 3 attempts).
4. The `POST /api/trips` endpoint is **idempotent**: re-submitting the same `offline_ref_id` returns the existing record instead of creating a duplicate.

---

## 4. Database Schema

All tables are managed by **Prisma ORM** and hosted on Supabase PostgreSQL.

### Entity-Relationship Overview

```
admins
  └── (standalone — no foreign keys)

guides
  └── trips: TripLog[]   (one guide → many trips)

trip_logs
  └── guide: Guide       (many trips → one guide)
```

### Model: `admins`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` (PK) | Auto-generated |
| `username` | `VARCHAR` UNIQUE | Login identifier |
| `password_hash` | `VARCHAR` | bcrypt hash (cost 12) |
| `created_at` | `TIMESTAMP` | Record creation time |

### Model: `guides`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` (PK) | Auto-generated |
| `full_name` | `VARCHAR` | Guide's full name |
| `pin_hash` | `VARCHAR` | bcrypt hash of guide password |
| `is_active` | `BOOLEAN` | Account activation status (default: `false`) |
| `created_at` | `TIMESTAMP` | Record creation time |

> New guides are created with `is_active = false`. An admin must explicitly activate them via the dashboard before the guide can log in.

### Model: `trip_logs`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` (PK) | Auto-generated |
| `guide_id` | `UUID` (FK) | References `guides.id` |
| `bus_number` | `VARCHAR` | Vehicle identifier |
| `route_from` | `VARCHAR` | Departure location |
| `route_to` | `VARCHAR` | Destination location |
| `guide_name` | `VARCHAR` | Denormalized guide name at time of trip |
| `driver_name` | `VARCHAR` | Bus driver name |
| `status` | `ENUM` | `draft` / `boarding` / `in_transit` / `arrived` |
| `boarding_photo_url` | `VARCHAR?` | Supabase Storage CDN URL |
| `arrival_photo_url` | `VARCHAR?` | Supabase Storage CDN URL |
| `boarding_photo_hash` | `VARCHAR?` | Perceptual hash for fraud detection |
| `arrival_photo_hash` | `VARCHAR?` | Perceptual hash (must differ from boarding) |
| `start_lat` / `start_lng` | `FLOAT?` | GPS coordinates at boarding |
| `arrival_lat` / `arrival_lng` | `FLOAT?` | GPS coordinates at arrival |
| `offline_ref_id` | `VARCHAR` UNIQUE | Client-generated UUID for idempotency |
| `created_at` | `TIMESTAMP` | Record creation time |
| `updated_at` | `TIMESTAMP` | Auto-updated on every write |
| `boarded_at` | `TIMESTAMP?` | When boarding was confirmed |
| `arrived_at` | `TIMESTAMP?` | When arrival was confirmed |

---

## 5. Core Workflows

### 5.1 Admin Dashboard Flow

```
Admin Browser
      │
      ├── GET /admin/login ──▶ Login page
      │       │
      │       ├── POST /api/admin/auth/login
      │       │       │── bcrypt.compare(password, passwordHash)
      │       │       └── Set-Cookie: hajj_auth (JWT, 24h, HttpOnly, SameSite=Lax)
      │       │
      │       └── Redirect ──▶ /admin/trips (default landing)
      │
      ├── /admin/trips
      │       ├── GET /api/admin/trips?status=&date=&guide_id=&page=
      │       │       └── Returns paginated list (25/page) with guide name
      │       │
      │       └── Click trip row ──▶ /admin/trips/:id
      │               ├── GET /api/admin/trips/:id (full detail)
      │               ├── TripPhotosGallery (lightbox, keyboard nav)
      │               └── TripMap (Leaflet, boarding→arrival polyline)
      │
      └── /admin/guides
              ├── GET /api/admin/guides (list all guides)
              ├── POST /api/admin/guides (create guide, hash password)
              ├── PATCH /api/admin/guides/:id { is_active: bool } ─── Toggle status
              ├── PATCH /api/admin/guides/:id { password: string } ── Reset password
              └── DELETE /api/admin/guides/:id (removes guide + trips)
```

### 5.2 Mobile Guide Flow

```
Guide Mobile Browser
      │
      ├── GET /login ──▶ Login page
      │       │
      │       ├── POST /api/auth/login
      │       │       ├── findFirst({ fullName })
      │       │       ├── Check isActive === true (returns 403 if inactive)
      │       │       ├── bcrypt.compare(pin, pinHash)
      │       │       └── Set-Cookie: hajj_auth (JWT, 24h, HttpOnly, SameSite=Lax)
      │       │
      │       └── Redirect ──▶ /trip
      │
      ├── /trip (page mount)
      │       ├── GET /api/auth/me ──▶ { id, name, role }
      │       │
      │       ├── GET /api/trips/active
      │       │       ├── IF active trip found (status ≠ 'arrived')
      │       │       │       └── Restore phase="arrival", show resume banner
      │       │       └── IF no active trip
      │       │               └── Show "Start New Trip" form (phase="boarding")
      │       │
      │       ├── [BOARDING PHASE]
      │       │       ├── Guide fills: busNumber, routeFrom, routeTo,
      │       │       │               guideName, driverName
      │       │       ├── CameraCapture → compress → hash → GPS
      │       │       ├── (Online) POST /api/uploads/local ──▶ Supabase Storage URL
      │       │       └── POST /api/trips { offline_ref_id, photo_url, ... }
      │       │               └── phase = "arrival"
      │       │
      │       └── [ARRIVAL PHASE]
      │               ├── CameraCapture → compress → hash → GPS
      │               ├── Anti-fraud: reject if hash === boarding hash
      │               ├── (Online) POST /api/uploads/local ──▶ Supabase Storage URL
      │               └── PATCH /api/trips/:id/status { status: "arrived", ... }
      │                       └── phase = "done" ──▶ Clear IndexedDB draft
      │
      ├── /history ──▶ GET /api/trips?page= (own trips only)
      │
      └── /profile ──▶ POST /api/auth/update-password
                        └── POST /api/auth/logout (clear cookie)
```

### 5.3 Offline Queue Flow

```
Network Lost
      │
      ├── Draft saved to IndexedDB (draft_trips store)
      │
      ├── Operation enqueued in IndexedDB (sync_queue store)
      │       └── { refId, type: "create"|"update_status", payload, attempts: 0 }
      │
      Network Restored
      │
      └── useSyncQueue processes queue:
              ├── attempt 1: after 2s
              ├── attempt 2: after 5s
              ├── attempt 3: after 10s
              └── API uses offline_ref_id for idempotency (no duplicates)
```

---

## 6. Security & Authentication

### Authentication Model

The system uses **stateless JWT authentication** stored in a server-set **HttpOnly cookie**, making tokens inaccessible to client-side JavaScript.

```
Token Contents (HS256 signed):
{
  sub:  "guide-uuid",        // user ID
  role: "guide" | "admin",   // RBAC role
  name: "Guide Full Name",   // display name
  iat:  1714220000,          // issued at
  exp:  1714306400           // expires (24h later)
}
```

### Cookie Security Properties

| Property | Value | Reason |
|---|---|---|
| `HttpOnly` | `true` | Prevents XSS JavaScript access |
| `SameSite` | `Lax` | Blocks CSRF while allowing PWA home-screen launches |
| `Secure` | `true` (production) | HTTPS-only in production |
| `Max-Age` | `86400` (24h) | Covers a full field workday |
| `Path` | `/` | Available to all routes |

### Role-Based Access Control (RBAC)

```
Route Pattern             | Required Role | Enforcement Layer
--------------------------|---------------|------------------
/admin/*                  | admin         | Middleware + Layout
/api/admin/*              | admin         | Middleware + API handler
/trip, /history, /profile | guide         | Middleware + Layout
/api/trips/*              | guide         | API handler (session.sub scoping)
/api/auth/login           | public        | Exempt
/login, /admin/login      | public        | Exempt
```

**Dual enforcement**: Every protected API route performs its own `getSession()` check in addition to the middleware guard, preventing bypass attacks.

**Data isolation**: Guide API routes query with `WHERE guideId = session.sub`, ensuring guides cannot access other guides' trip data even with a valid token.

### Password Security

- All passwords hashed with **bcrypt** at cost factor **12** (~300ms per hash — standard brute-force resistance).
- Guides cannot retrieve their own password; only an admin-triggered reset is possible.
- Password minimum length enforced at 4 characters (API-level validation).

### Anti-Fraud Measures

- **Duplicate photo detection**: `boarding_photo_hash` is stored and compared against `arrival_photo_hash`. Identical hashes (same photo used for both events) are rejected at the API layer with HTTP 422.
- **Guide binding**: `guideId` is set from the server-side JWT (`session.sub`), not from client-supplied data. A guide cannot forge a trip under another guide's identity.

---

## 7. Infrastructure & Deployment

### Hosting: Vercel

The entire application (frontend + API routes) is deployed as a **serverless application on Vercel**.

| Aspect | Detail |
|---|---|
| Deployment model | Serverless (Edge-compatible middleware, Node.js API routes) |
| Build tool | Turbopack (configured in `next.config.ts`) |
| CI/CD | `npx vercel --prod` from local CLI; auto-deploy on git push configurable |
| Environment variables | Managed via Vercel Dashboard / `.env.local` for local development |
| API latency | EU Central (eu-central-1) — co-located with database region |

### Database: Supabase PostgreSQL

| Aspect | Detail |
|---|---|
| Provider | Supabase (managed PostgreSQL on AWS) |
| Region | `aws-1-eu-central-1` |
| Connection (runtime) | PgBouncer pooler, port `6543`, `pgbouncer=true` mode |
| Connection (migrations) | Direct connection, port `5432` via `DIRECT_URL` |
| ORM | Prisma 7.8.0 with `@prisma/adapter-pg` (native driver) |
| Migrations | `prisma migrate deploy` (production) |
| Seeding | `npm run seed` (tsx + bcrypt, wipes and re-seeds admins) |

> **Why two connection strings?** PgBouncer (pooler) is required for serverless functions which may open thousands of short-lived connections. However, Prisma schema migrations require direct connections to execute DDL statements — PgBouncer's transaction-mode pooling is incompatible with DDL.

### File Storage: Supabase Storage

| Aspect | Detail |
|---|---|
| Provider | Supabase Storage (S3-compatible) |
| Bucket | `trips-photos` (public read) |
| Naming | `{timestamp}-{random}.{ext}` (no predictable enumeration) |
| Allowed types | `image/jpeg`, `image/png`, `image/webp` |
| Max file size | 5 MB per upload |
| Client | `@supabase/supabase-js` (lazy singleton pattern) |

### Environment Variable Reference

| Variable | Used By | Description |
|---|---|---|
| `DATABASE_URL` | Prisma (runtime) | Pooler connection string |
| `DIRECT_URL` | Prisma (migrations) | Direct connection string |
| `JWT_SECRET` | `src/lib/auth.ts` | HMAC-SHA256 signing key |
| `NEXT_PUBLIC_SUPABASE_URL` | `src/lib/supabase.ts` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `src/lib/supabase.ts` | Supabase public anon key |

### Key Source-to-Route Mapping

| File / Path | Purpose |
|---|---|
| `src/middleware.ts` | JWT verification, route protection, static asset bypass |
| `src/lib/auth.ts` | JWT sign/verify, cookie header generation |
| `src/lib/prisma.ts` | Global Prisma singleton (hot-reload safe) |
| `src/lib/supabase.ts` | Lazy Supabase client (build-time safe) |
| `src/app/(guide)/trip/page.tsx` | Core mobile guide workflow |
| `src/app/admin/(protected)/` | Admin dashboard pages |
| `src/app/api/trips/` | Guide-facing trip REST API |
| `src/app/api/admin/` | Admin-facing management API |
| `src/hooks/useDraft.ts` | IndexedDB draft persistence |
| `src/hooks/useSyncQueue.ts` | Offline queue with retry backoff |
| `src/components/TripMap.tsx` | Leaflet map (dynamic import, SSR-safe) |
| `src/components/TripPhotosGallery.tsx` | Lightbox photo viewer with keyboard nav |
| `prisma/schema.prisma` | Database schema definition |
| `prisma/seed.ts` | Production seed (wipe + admin creation) |
| `public/sw.js` / `public/manifest.json` | PWA service worker and manifest |

---

*End of Technical Report*

*Prepared by: **Khalid Sulaimani** — Full Stack Developer & Full Stack Robotic Engineer*
