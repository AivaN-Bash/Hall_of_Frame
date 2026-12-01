# Hall of Fame

> A *DARK*-inspired personal full-stack media archive for series, films, anime, games, and music — pairing a scroll-choreographed 3D helix ribbon hero, frosted-glass collection folders, and Apple-smooth motion with a same-origin **Vercel Functions (`sin1`)** API backed by **Supabase PostgreSQL + Storage (`ap-southeast-1`)**.

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vercel Functions](https://img.shields.io/badge/Vercel_Functions-sin1_(Singapore)-000000?style=flat-square&logo=vercel&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Java 21](https://img.shields.io/badge/Optional_Java_API-Spring_Boot_3.4-6DB33F?style=flat-square&logo=springboot&logoColor=white)

---

## Architecture

Both the React frontend and the `/api/*` serverless backend run on the **same Vercel origin in Singapore (`sin1`)**, sitting in the same region as **Supabase (`ap-southeast-1`)** for ~140ms warm API responses, zero CORS preflight overhead, and **$0/month** hosting.

```mermaid
flowchart LR
    User["Browser / Mobile"] --> Vercel["Vercel (sin1 · Singapore)"]
    subgraph Vercel
        Web["React 19 + Vite SPA"]
        Fn["TypeScript Serverless API (/api/*)"]
    end
    Web -->|"Same-origin REST + JWT"| Fn
    Fn -->|"Supabase JS (ap-southeast-1)"| DB[("Supabase PostgreSQL 17 (RLS Enabled)")]
    Fn -->|"Magic-byte validated uploads"| Bucket[("Supabase Storage: posters")]
    Web -.->|"Public CDN URLs"| Bucket
```

---

## Highlights

- ***DARK* (Winden) Aesthetic & Apple-Smooth Motion:** Rain-soaked pine/amber cave lighting, 35mm film grain overlay, geometric triquetra motif, quintic deceleration curves (`[0.22, 1, 0.36, 1]`), critically damped spring indicators, and smooth `AnimatePresence` route transitions.
- **3D Helix Ribbon Hero:** Scroll-driven 3D poster ribbon transitioning into a color-matched closing grid with animated gradient typography and responsive mobile scaling.
- **Glass Folder Collections:** Interactive frosted-glass category folders with procedural palette-matched marble art and fanned entry previews.
- **Global Archive Search (`⌘K` / `Ctrl+K`):** Spring-animated search palette across titles, collections, tags, release years, and tiers with full keyboard navigation (`↑`, `↓`, `↵`, `Esc`).
- **Tier & Tag Filtering:** URL-synced tier pills (`S` / `A` / `B` / `C`), tag chips, text search, and ranking/rating/newest sorting on category pages.
- **In-Site Admin & Cloud Uploads:** JWT-authenticated drawers to create, edit, and reorder entries/categories, drag-and-drop poster uploads (magic-byte validated) straight to Supabase Storage, and toast notifications.
- **Resilient Public Reads:** Falls back seamlessly to the built-in archive (`web/src/lib/fallbackData.ts`) if offline or when running frontend-only without env vars.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`/web/src`)** | Vite 6, React 19, TypeScript 5.8, Tailwind CSS v4, Motion (`motion/react`), React Router 7, Lucide Icons |
| **Production API (`/web/api`)** | Vercel Serverless Functions (Node.js, `sin1`), `@supabase/supabase-js`, `jose` (HS256 JWT) |
| **Database & Storage** | Supabase PostgreSQL 17 (`ap-southeast-1`, Row Level Security enabled) & Supabase Storage (`posters` bucket) |
| **Optional Java Backend (`/api`)** | Java 21, Spring Boot 3.4.5, Spring Security (JWT), Spring Data JPA, Flyway, H2 integration tests |

---

## Project Structure

```text
.
├── web/                                # Vercel project root (Frontend + Serverless API)
│   ├── vercel.json                     # Pins functions to sin1 + /api/* and SPA rewrites
│   ├── api/                            # Production Vercel Serverless API (Node.js / TS)
│   │   ├── index.ts                    # Web API route handler (GET/POST/PUT/PATCH/DELETE)
│   │   └── _lib/
│   │       ├── supabase.ts             # Lazy Supabase client (service role + RLS read fallback)
│   │       ├── auth.ts                 # HS256 JWT (jose) + timing-safe admin verification
│   │       └── helpers.ts              # Slugs, error envelopes, magic-byte image validation
│   └── src/
│       ├── components/
│       │   ├── admin/                  # Drawers + drag-and-drop ImageUploadField
│       │   ├── entries/                # Reusable EntryCard
│       │   ├── home/                   # HelixRibbonHero, GlassFolder
│       │   ├── layout/                 # Navbar, CommandSearch (⌘K), Footer, ErrorBoundary
│       │   └── ui/                     # Button, Input, Badge, Skeleton, Toast, TextGradient
│       ├── lib/                        # api.ts, auth.tsx, site.tsx, motion.tsx, constants.ts, fallbackData.ts
│       ├── pages/                      # Home, Collections, Category, Entry, About, Login, Admin
│       └── styles/                     # tokens.css (Winden/DARK palette & fluid typography)
├── api/                                # Optional Spring Boot 3.4 backend (Java 21 + Maven)
│   ├── Dockerfile                      # Multi-stage Temurin 21 Alpine build
│   └── src/                            # Controllers, services, Flyway migrations, MockMvc tests
├── docker-compose.yml                  # Optional local PostgreSQL 16 (for Java API dev)
└── .editorconfig                       # Consistent LF / indentation rules across TS & Java
```

---

## REST API Reference

| Method & Endpoint | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Liveness check (`status`, `runtime: vercel-sin1`, `database`, `storage`, `timestamp`) |
| `GET /api/site` | Public | Site identity, hero copy, About sections, and total entry count |
| `GET /api/categories` | Public | Ordered collections with entry previews |
| `GET /api/entries` | Public | Filterable entries (`?category=`, `?tag=`, `?tier=S\|A\|B\|C`, `?q=`, `?sort=rank\|rating\|newest`, `?featured=true`) |
| `GET /api/entries/{slug}` | Public | Full entry review, spoiler moment, related entries, prev/next navigation |
| `POST /api/auth/login` | Public | Authenticates admin and returns HS256 JWT |
| `GET /api/auth/me` | Auth | Returns current authenticated user info |
| `POST/PUT/DELETE /api/entries/**` | Admin | Create, update, delete, or `PATCH /api/entries/reorder` |
| `POST/PUT/DELETE /api/categories/**` | Admin | Create, update, delete, or `PATCH /api/categories/reorder` |
| `PUT /api/site` | Admin | Update hero copy, portrait, and About page content |
| `POST /api/uploads` | Admin | Multipart image upload (magic-byte validated, max 4.5 MB) to Supabase Storage |

---

## Quick Start (Local Development)

### Frontend Only (Instant — uses built-in fallback archive)
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:5173`. Press **`⌘K` / `Ctrl+K`** anywhere to open global archive search.

### Full Stack with Vercel Functions + Supabase Locally
```bash
cd web
npm install
npx vercel dev
```
Set your local `.env` in `web/` using the variables below (or run `npx vercel env pull`).

### Optional: Running the Java / Spring Boot API Locally
Requires **Java 21+** and **Maven 3.9+** (plus Docker Desktop for local Postgres):
```bash
docker compose up -d
cd api && mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

---

## Environment Variables (Vercel `/web` Project)

| Variable | Required | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable key (`sb_publishable_...`) for RLS-protected public reads |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin | Secret / `service_role` key (mark **Sensitive** in Vercel) for admin writes & Storage uploads |
| `SUPABASE_STORAGE_BUCKET` | Optional | Public Storage bucket name (default: `posters`) |
| `ADMIN_USERNAME` | Admin | Admin login username (default: `admin`) |
| `ADMIN_PASSWORD` | Admin | Admin login password (mark **Sensitive** in Vercel) |
| `JWT_SECRET` | Admin | Long random secret used to sign JWTs (mark **Sensitive** in Vercel) |
| `VITE_API_BASE_URL` | Optional | Leave **empty** on Vercel so the frontend calls same-origin `/api/*` in `sin1` |

---

## Testing & Verification

```bash
# Frontend TypeScript check + production bundle
cd web && npm run build

# Optional Java API integration tests (H2 in PostgreSQL mode)
cd api && mvn test
```

---

## Deployment

- **Database & Storage (Supabase — `ap-southeast-1`):**
  - Tables in `public` (`categories`, `entries`, `tags`, `entry_tags`, `site_settings`, `users`) have Row Level Security enabled — public read-only on archive tables, `users` completely locked down.
  - Public `posters` bucket serves uploaded cover art permanently via Supabase CDN.
- **Web + API (Vercel — `sin1`):**
  - Root directory: `web`, Build command: `npm run build`, Output directory: `dist`.
  - `web/vercel.json` pins serverless functions to `sin1` and rewrites `/api/*` to `/api/index` and all other paths to `/index.html`.
