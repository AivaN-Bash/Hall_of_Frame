# Hall of Fame

> A personal full-stack media archive for series, films, anime, games, and music — pairing a scroll-choreographed 3D helix hero and frosted-glass collection folders with a Spring Boot 3 REST API and Supabase PostgreSQL + Storage backend.

![Java 21](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot 3.4](https://img.shields.io/badge/Spring_Boot-3.4.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

---

## Architecture

```mermaid
flowchart LR
    User["Browser / Mobile"] --> Web["React 19 + Vite SPA (Vercel)"]
    Web -->|"REST / JWT (with offline fallback)"| API["Spring Boot 3.4 API (Render Docker)"]
    API -->|"JDBC + HikariCP + Flyway"| DB[("Supabase PostgreSQL 17 (RLS Enabled)")]
    API -->|"Supabase Storage REST"| Bucket[("Supabase Storage: posters")]
    Web -.->|"Public CDN URLs"| Bucket
```

---

## Highlights

- **3D Helix Ribbon Hero:** Scroll-driven 3D poster ribbon transitioning into a color-matched closing grid with animated gradient typography and responsive mobile scaling.
- **Glass Folder Collections:** Interactive frosted-glass category folders with procedural palette-matched marble art and fanned entry previews.
- **Global Archive Search (`⌘K` / `Ctrl+K`):** Instant modal search across titles, collections, tags, release years, and tiers with full keyboard navigation (`↑`, `↓`, `↵`, `Esc`).
- **Tier & Tag Filtering:** URL-synced tier pills (`S` / `A` / `B` / `C`), tag chips, text search, and ranking/rating/newest sorting on category pages.
- **Resilient Public Reads:** Falls back seamlessly to the built-in archive (`web/src/lib/fallbackData.ts`) if no API URL is set or while the backend cold-starts.
- **In-Site Admin & Cloud Uploads:** JWT-authenticated drawers to create, edit, and reorder entries/categories, drag-and-drop poster uploads (magic-byte validated) directly to Supabase Storage (with automatic local disk fallback in dev), and toast notifications.
- **Hardened Backend:** Stateless JWT auth, per-IP login rate limiting (5 attempts / 60s), Row Level Security (RLS) on all public Supabase tables, and structured JSON error envelopes.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`/web`)** | Vite 6, React 19, TypeScript 5.8, Tailwind CSS v4, Motion, React Router 7, Lucide Icons |
| **Backend (`/api`)** | Java 21, Spring Boot 3.4.5, Spring Security (JWT via `jjwt`), Spring Data JPA, Flyway, HikariCP |
| **Database & Storage** | Supabase PostgreSQL 17 (Session Pooler + RLS) & Supabase Storage (`posters` bucket); Docker PostgreSQL 16 for local dev |
| **Hosting** | Vercel (`/web`) + Render Docker (`/api`) + Supabase |

---

## Project Structure

```text
.
├── api/                                # Spring Boot 3.4 backend (Java 21 + Maven)
│   ├── Dockerfile                      # Multi-stage Temurin 21 Alpine build (non-root user)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/halloffame/
│       │   ├── config/                 # SecurityConfig, StorageConfig, AppProperties
│       │   ├── controller/             # Auth, Category, Entry, Site, Upload, Health
│       │   ├── dto/                    # Java record request/response DTOs
│       │   ├── entity/                 # JPA entities (Category, Entry, Tag, SiteSettings, User)
│       │   ├── exception/              # GlobalExceptionHandler + typed ApiException hierarchy
│       │   ├── repository/             # Spring Data JPA + Specifications
│       │   ├── security/               # JwtService, JwtAuthFilter, LoginRateLimitFilter
│       │   ├── seed/                   # DevSeedRunner (dev profile sample archive)
│       │   └── service/                # Domain services + LocalStorageService / SupabaseStorageService
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── db/migration/           # Flyway SQL migrations (V1__init.sql)
│       └── test/                       # H2-backed MockMvc integration tests
├── web/                                # React 19 + TypeScript frontend
│   ├── vercel.json                     # SPA fallback rewrites
│   └── src/
│       ├── components/
│       │   ├── admin/                  # Drawers + drag-and-drop ImageUploadField
│       │   ├── entries/                # Reusable EntryCard
│       │   ├── home/                   # HelixRibbonHero, GlassFolder
│       │   ├── layout/                 # Navbar, CommandSearch (⌘K), Footer, ErrorBoundary
│       │   └── ui/                     # Button, Input, Badge, Skeleton, Toast, TextGradient
│       ├── lib/                        # api.ts, auth.tsx, site.tsx, constants.ts, types.ts, fallbackData.ts
│       ├── pages/                      # Home, Collections, Category, Entry, About, Login, Admin
│       └── styles/                     # tokens.css (Winden/DARK palette & fluid golden-ratio typography)
├── docker-compose.yml                  # Optional local PostgreSQL 16
├── render.yaml                         # Render web service blueprint (wired for Supabase)
└── .editorconfig                       # Consistent LF / indentation rules across Java & TS
```

---

## REST API Reference

| Method & Endpoint | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Liveness check (`status`, active `storage` provider, `timestamp`) |
| `GET /api/site` | Public | Site identity, hero copy, About sections, and total entry count |
| `GET /api/categories` | Public | Ordered collections with entry previews |
| `GET /api/entries` | Public | Filterable entries (`?category=`, `?tag=`, `?tier=S\|A\|B\|C`, `?q=`, `?sort=rank\|rating\|newest`, `?featured=true`) |
| `GET /api/entries/{slug}` | Public | Full entry review, spoiler moment, related entries, prev/next navigation |
| `GET /api/uploads/{filename}` | Public | Serves locally stored uploads (when Supabase Storage is disabled) |
| `POST /api/auth/login` | Public* | Authenticates admin and returns JWT (*rate-limited: 5 req/min per IP) |
| `GET /api/auth/me` | Auth | Returns current authenticated user info |
| `POST/PUT/DELETE /api/entries/**` | Admin | Create, update, delete, or `PATCH /api/entries/reorder` |
| `POST/PUT/DELETE /api/categories/**` | Admin | Create, update, delete, or `PATCH /api/categories/reorder` |
| `PUT /api/site` | Admin | Update hero copy, portrait, and About page content |
| `POST /api/uploads` | Admin | Multipart image upload (magic-byte validated, max 5 MB) |

---

## Quick Start (Local Development)

### Prerequisites
- **Java 21+** (`JAVA_HOME` pointing to JDK 21 or 23) and **Maven 3.9+**
- **Node.js 20+** and **npm 10+**
- **Database:** Either Supabase PostgreSQL or **Docker Desktop** for local Postgres 16

### 1. Configure Environment Files
```bash
cp .env.example .env
cp api/.env.example api/.env
cp web/.env.example web/.env
```

### 2. Start Database (Local Docker Option)
```bash
docker compose up -d
```

### 3. Run the API
```bash
cd api
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```
Default local admin credentials (overridable via env vars, synced on startup):
- **Username:** `admin`
- **Password:** `change-me-dev-password`

### 4. Run the Frontend
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:5173`. Press **`⌘K` / `Ctrl+K`** anywhere to open global archive search.

---

## Environment Variables

### Backend (`/api`)

| Variable | Required | Description |
| --- | --- | --- |
| `DB_URL` | Prod | JDBC URL — for Supabase Session Pooler: `jdbc:postgresql://aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require` |
| `DB_USERNAME` | Prod | Postgres username (e.g. `postgres.<project-ref>`) |
| `DB_PASSWORD` | Prod | Postgres database password |
| `SUPABASE_URL` | Optional | Supabase project URL (`https://<project-ref>.supabase.co`) — enables Supabase Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Supabase secret / `service_role` key for server-side Storage uploads |
| `SUPABASE_STORAGE_BUCKET` | Optional | Public Storage bucket name (default: `posters`) |
| `CORS_ALLOWED_ORIGIN` | Prod | Comma-separated allowed frontend origins (e.g. `https://web-two-theta-28.vercel.app`) |
| `JWT_SECRET` | Prod | Long random secret used to sign JWTs |
| `ADMIN_USERNAME` | Prod | Admin login username |
| `ADMIN_PASSWORD` | Prod | Admin login password (BCrypt-hashed on startup) |
| `SPRING_PROFILES_ACTIVE` | Optional | Set `dev` only to auto-seed sample entries on an empty DB |

### Frontend (`/web`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Prod | Deployed API origin (e.g. `https://hall-of-fame-api-2wvg.onrender.com`) |

---

## Testing & Verification

```bash
# Backend integration tests (runs against in-memory H2 in PostgreSQL mode)
cd api && mvn test

# Frontend TypeScript check + production bundle
cd web && npm run build
```

---

## Deployment

- **Database & Storage (Supabase):**
  - Schema tables live in `public` with Row Level Security enabled (public `SELECT` on archive tables; `users` fully locked down).
  - Public `posters` bucket stores uploaded cover art permanently on Supabase CDN.
- **API (Render via `render.yaml`):**
  - Docker web service built from `api/Dockerfile` with health check at `/api/site` (or `/api/health`).
  - Uses Supabase Session Pooler (`port 5432`) for IPv4 compatibility and Flyway advisory-lock safety.
- **Web (Vercel):**
  - Root directory: `web`, Build command: `npm run build`, Output directory: `dist`.
  - `web/vercel.json` handles client-side React Router rewrites.
