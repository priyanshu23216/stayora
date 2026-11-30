<div align="center">

  <!-- Custom Self-Hosted Animated Stayora Header (Official Stayora Logo Mark) -->
  <img width="100%" src="./public/images/readme-hero.svg" alt="Stayora - Curated Stays. Zero Guesswork." />

  <br/><br/>

  <p>
    <a href="https://bookstayora.in" target="_blank"><img src="https://img.shields.io/badge/Live-bookstayora.in-0071E3?style=for-the-badge&logo=cloudflare&logoColor=FFFFFF" alt="Live at bookstayora.in"></a>
    <img src="https://img.shields.io/badge/Node.js-24%20LTS-1D1D1F?style=for-the-badge&logo=nodedotjs&logoColor=339933" alt="Node.js 24 LTS">
    <img src="https://img.shields.io/badge/Express-5.x-1D1D1F?style=for-the-badge&logo=express&logoColor=F5F5F7" alt="Express 5">
    <img src="https://img.shields.io/badge/MySQL-8.0-1D1D1F?style=for-the-badge&logo=mysql&logoColor=4479A1" alt="MySQL 8.0">
    <img src="https://img.shields.io/badge/Redis-Upstash%20TLS-1D1D1F?style=for-the-badge&logo=redis&logoColor=FF4438" alt="Redis">
    <img src="https://img.shields.io/badge/Zod-Validation-1D1D1F?style=for-the-badge&logo=zod&logoColor=3E67B1" alt="Zod">
  </p>
  <p>
    <img src="https://img.shields.io/badge/Docker-Alpine%2080MB-1D1D1F?style=for-the-badge&logo=docker&logoColor=2496ED" alt="Docker">
    <img src="https://img.shields.io/badge/Azure-Container%20Apps-1D1D1F?style=for-the-badge&logo=microsoftazure&logoColor=0078D4" alt="Azure Container Apps">
    <img src="https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-1D1D1F?style=for-the-badge&logo=githubactions&logoColor=2088FF" alt="GitHub Actions CI/CD">
    <img src="https://img.shields.io/badge/Cloudinary-CDN-1D1D1F?style=for-the-badge&logo=cloudinary&logoColor=3448C5" alt="Cloudinary">
    <img src="https://img.shields.io/badge/Resend-Emails-1D1D1F?style=for-the-badge&logo=resend&logoColor=FFFFFF" alt="Resend">
  </p>

  <p>
    <strong>Stayora</strong> is a full-stack, security-hardened hospitality marketplace live in production at <a href="https://bookstayora.in" target="_blank"><strong>bookstayora.in</strong></a>, engineered to connect travelers, property hosts, and platform administrators. Built with an 11-table MySQL relational schema, Redis session &amp; O(1) versioned query caching with live MySQL fallback, race-condition-safe transactional <strong>multi-room</strong> bookings with peak nightly occupancy checks, an Apple-inspired UI/UX and transactional email system (translucent glass navigation, Spotlight search, frosted-glass filters, adaptive Bento galleries &amp; fullscreen lightbox, frosted confirmation &amp; celebration sheets), a <strong>My Bookings</strong> dashboard with policy-snapshotted cancellations &amp; verified guest reviews, a complete <strong>Host Portal</strong>, an <strong>Admin Moderation Portal</strong> with strict separation of duties, Cloudinary multi-image uploads with binary magic-byte checks, synchronizer-token CSRF, isolated per-signup UUID OTP sessions, state-verified Google OAuth 2.0, Docker containerization, and automated GitHub Actions CI/CD to Microsoft Azure.
  </p>

</div>

---

## 🌐 Live Production Architecture & CI/CD

Stayora runs in production at **[https://bookstayora.in](https://bookstayora.in)** (`www.bookstayora.in` 301-redirects to the apex domain) on a containerized cloud stack with automated push-to-deploy:

```text
git push origin main
        │
        ▼
GitHub Actions (.github/workflows/deploy.yml)
  ├─ Docker Buildx (linux/amd64, node:24-alpine, non-root USER node, ~80 MB)
  ├─ Push immutable tag :${{ github.sha }} + :latest -> Private Docker Hub
  └─ Azure CLI rollout -> Azure Container Apps (zero-downtime new revision)
        │
        ▼
Cloudflare Edge Worker (https://bookstayora.in)
        │  HTTPS + X-Forwarded-Host
        ▼
Azure Container Apps (East Asia · Scale-to-Zero 0-5 replicas · GET /health)
  ├─ Azure Database for MySQL 8.0 Flexible Server (India South Central · TLS/SSL)
  ├─ Upstash Redis (TLS rediss:// · Sessions, OTPs, Lua Rate Limits & O(1) Cache)
  ├─ Cloudinary HTTPS CDN (Property & Room Galleries)
  └─ Resend HTTPS API (noreply@bookstayora.in · Reply-To: support@bookstayora.in)
```

| Layer | Production Service & Configuration |
|---|---|
| **Edge & Custom Domain** | **Cloudflare Workers** reverse proxy (`https://bookstayora.in`, automatic `www` -> apex 301 redirect) + **Cloudflare Email Routing** (`support@bookstayora.in`) |
| **Application Runtime** | **Azure Container Apps** (`East Asia`, Consumption profile, scale-to-zero `0-5` replicas, `GET /health` probe, graceful `SIGTERM`/`SIGINT` connection draining) |
| **Container Image** | `node:24-alpine` (~80 MB, 0 npm vulnerabilities, non-root `USER node`, layer-cached `npm ci --omit=dev`, private Docker Hub registry) |
| **Relational Database** | **Azure Database for MySQL 8.0 Flexible Server** (`India South Central`, TLS/SSL enforced via `DB_SSL=true`, automated backups) |
| **Cache & Sessions** | **Upstash Redis** over TLS (`REDIS_URL=rediss://...`, `ioredis` + `connect-redis`) with graceful live MySQL fallback |
| **Media & Email** | **Cloudinary** (`secure: true` HTTPS CDN) &amp; **Resend HTTPS API** (8 Apple-style HTML transactional templates) |
| **CI/CD Pipeline** | **GitHub Actions** (`.github/workflows/deploy.yml`) building `linux/amd64` images, tagging by immutable commit SHA, and updating Azure Container Apps revisions automatically |

---

## 📌 Architectural Highlights

- **Clean Hospitality Relational Model:** 11-table MySQL 8 schema (auto-bootstrapped via `database/init.sql` with 24 master amenities) enforcing foreign keys and relational integrity across `users`, `properties`, `rooms`, photo galleries, `amenities`, `review` (with `UNIQUE KEY (BOOKING_ID)` &amp; `CHECK (RATING BETWEEN 1 AND 5)`), `bookings`, and `payments` - including `bookings.rooms_count` for multi-room reservations, `bookings.cancellation_policy` snapshots, and `users.session_version` for instant cross-device session revocation.
- **Apple-Inspired Minimalist UI/UX &amp; Frosted Confirmation Sheets:** Cohesive mobile-first design system featuring Stayora's custom inline SVG brand mark (`views/partials/brand-mark.ejs`, `favicon.svg`, `logo-mark.svg`), full-bleed editorial homepage with 120fps scroll reveal &amp; parallax (`homeMotion.js`), translucent glass sticky navigation + Spotlight destination popover (`navbar.js`), frosted-glass segmented listings filter bar (`listingsFilter.js`), adaptive 1-5+ photo Bento property galleries with a **fullscreen photo lightbox** (`showGallery.js`), checkout submit loading spinner (`bookingPrice.js`), one-time **Booking Confirmed** celebration sheet with animated checkmark (`guestBookings.js`), frosted **Cancel Booking** sheet with mobile bottom-sheet &amp; refund breakdown, one-time **Welcome to Stayora Hosting** onboarding modal (`hostWelcome.js`), and 120fps post-paint flash notifications.
- **Unified Apple-Style Transactional Email System (`utils/mailer.js`):** 8 cohesive, responsive HTML emails powered by Resend HTTPS API and shared design primitives (`renderEmailLayout`, `renderDetailCard`, `renderCallout`, `renderButton`, `renderBadge`): signup OTP (with request `refCode`), multi-room booking confirmation, itemized booking cancellation, password reset, password change security alert, property approved, property rejected, and first-time host welcome (`sendHostWelcomeEmail`). Booking and hosting emails include `Reply-To: support@bookstayora.in` with reply-inviting footers, while auth and security alerts remain strictly no-reply.
- **Complete Host Portal - Property/Room CRUD &amp; Guest Bookings (`/host`):** Full property management (`/host/dashboard` with one-time host welcome onboarding modal, create, view more, edit, delete), nested room management (`/host/listings/:propertyId/rooms/*`), and a dedicated **Guest Bookings** console (`/host/bookings`) featuring auto check-out completion sync, 4 KPI cards (All, Upcoming &amp; Ongoing, Completed, **Earned Revenue** excluding cancellations), segmented status tabs, IDOR-safe property filter dropdown, multi-room counts, guest contact details, booking references, and deterministic 10-per-page pagination. All writes use transactional MySQL queries, pessimistic `FOR UPDATE` locks, automatic property stat syncing, post-approval re-moderation, active-booking guards, and frosted confirmation modals.
- **Admin Moderation Portal &amp; Separation of Duties (`/admin`):** Role-protected moderation panel (`/admin/dashboard`) with KPI summary cards, segmented `All` / `Pending` / `Approved` / `Rejected` tabs, 12-per-page pagination, full property/room review pages (`/admin/listings/:propertyId`), **Approve** (blocked if 0 bookable rooms exist, with automated host notification email), frosted **Reject / Delist** modal with Zod-validated reasons &amp; active-booking warning alerts, and atomic **Verified Host** badge toggling (`users.is_host_verified`). Admin accounts follow strict separation of duties - blocked from bookings, reviews, host upgrades, and Google OAuth auto-linking.
- **Race-Condition-Safe Multi-Room Booking Engine (`/bookings`):** End-to-end room reservation flow (`/bookings/new/:roomId`) supporting **multiple rooms of a room type in a single booking** (`bookings.rooms_count`, subject to live availability and scaled capacity `CAPACITY × roomsCount`). Powered by MySQL ACID transactions, pessimistic row-level locking (`SELECT ... FOR UPDATE`), **peak nightly occupancy** calculation across `[checkIn, checkOut)` summing `rooms_count`, strict calendar-date &amp; stay-horizon bounds (max 60 nights, max 365 days advance, max 15 active bookings per user), same-day check-in cutoff enforcement, double-submit lock + checkout spinner, `bookings.cancellation_policy` snapshotting, backend price calculation (`nights × price × roomsCount`), host self-booking prevention, non-blocking confirmation emails, and a one-time post-booking celebration modal on `/guest/dashboard`.
- **My Bookings, Policy-Snapshotted Cancellations &amp; Verified Guest Reviews (`/guest/dashboard`):** Accessible to guests and hosts (`isLoggedIn` + `isGuest`). Features live MySQL reads, timezone-consistent auto check-out completion sync (`confirmed` -> `completed`), live `Ongoing` stay detection, room-count badges, 4 KPI cards, segmented tabs, 10-per-page pagination, and a frosted-glass cancellation sheet powered by `utils/cancellationPolicy.js` (Flexible 24h, Free 48h, 4-tier Moderate 5d/3d/48h, and Strict 7d slabs). Completed stays unlock a **1-time Verified Review Modal** (1-5 star picker + 10-1000 char comment) protected by Zod validation, rate limiting, ownership + `completed`-only checks, DB `UNIQUE KEY (BOOKING_ID)` race protection, and instant property/listings cache refresh.
- **High-Performance Redis Layer, O(1) Invalidation &amp; Graceful Fallback:** Redis-backed session persistence (`ioredis` with `REDIS_URL` TLS support &amp; `maxRetriesPerRequest: 3` + `connect-redis`), OTP/reset-token storage, 10-minute TTL caching for `/listings`, `/categories` (`categories:all`), `/destinations` (`destinations:popular`), and `/listings/:id` (`property:${id}`), using an **O(1) version counter** (`stayora:listings:version`) instead of blocking `KEYS *` scans - automatically invalidated across all host CRUD, admin moderation, and guest review mutations, falling back cleanly to live MySQL reads if Redis is temporarily unavailable, and never caching empty queries to prevent cache-bombing DoS.
- **Containerized &amp; Cloud-Resilient Runtime:** Minimal `node:24-alpine` `Dockerfile`, one-command 3-container `docker-compose.yml` (`mysql:8.0`, `redis:7-alpine`, `app`) with healthchecks &amp; private bridge networking, lightweight `GET /health` probe endpoint mounted ahead of rate limiting and sessions, and graceful `SIGTERM`/`SIGINT` shutdown draining active HTTP requests before closing MySQL (`db.end()`) and Redis (`redis.quit()`).

---

## 🛡️ Security Architecture & Hardening

Stayora implements **Defense in Depth** across every layer of the application, container, and cloud pipeline:

### 1. CSRF, Cross-Origin & Session Cookie Protection (`middlewares/csrf.js`, `config/session.js`, `server.js`)
- **Zero Session &amp; Zero CSRF Token Creation on `GET`:** Unauthenticated `GET` requests (including `/health`, `/favicon.ico`, and `/.well-known` probes) never create a Redis session or cookie (`saveUninitialized: false`, conditional flash reads), preventing Redis session-flooding DoS. Even for logged-in users, `GET` requests **never generate** CSRF tokens - `csrfProtection` only reads an existing `req.session.csrfToken` into `res.locals.csrfToken`.
- **Login-Time Synchronizer Token Pattern:** A 256-bit cryptographically random CSRF token (`crypto.randomBytes(32)`) is generated **once inside the Redis session when authentication succeeds** (`POST /authenticate/login/verify`, `POST /authenticate/signup/verify-otp`, and `GET /authenticate/google/callback`), embedded via `<input type="hidden" name="_csrf">` across all state-changing EJS forms, and verified with `crypto.timingSafeEqual` on every authenticated `POST`, `PUT`, `PATCH`, and `DELETE` request.
- **Fail-Closed Origin / Referer Verification &amp; Proxy Hardening:** Pre-auth `POST` routes (login, signup, OTP, forgot/reset password) enforce same-origin (`Origin` / `Referer` host === server `Host`) and **fail closed** (`403 Forbidden`) when both `Origin` and `Referer` are missing, cross-origin, or `Origin: null`; all authenticated mutations enforce **both** `Origin`/`Referer` and `_csrf`. Supports `X-Forwarded-Host` (strictly when `TRUST_PROXY=1` or `NODE_ENV=production`) behind Cloudflare Workers &amp; Azure ingress.
- **Browser-Safe `Referrer-Policy`:** Configures Helmet with `Referrer-Policy: strict-origin-when-cross-origin` so browsers send the real `Origin` on same-site `POST` forms while stripping paths/tokens on cross-origin navigations and HTTPS -> HTTP downgrades.
- **Multipart Bypass Prevention:** `multipart/form-data` CSRF deferral is strictly restricted to an explicit allowlist of the 4 Multer host upload routes (which run `verifyCsrfToken` immediately after Multer); all other routes reject multipart requests without a valid CSRF token (`403 Forbidden`).
- **Strict Session Cookies:** Custom cookie name (`stayora.sid`), `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production, 7-day expiry, `trust proxy` support, and startup `SESSION_SECRET` minimum-length enforcement.
- **Safe HTTP Methods Only:** All state-mutating actions (`POST /listings/update/host`, `POST /authenticate/logout`, approve/reject/delete/cancel) require `POST` / `PUT` / `PATCH` / `DELETE` - zero state changes on `GET`.

### 2. Authentication, OTP & Session Security (`routes/authentication.js`, `config/passport.js`)
- **Isolated Per-Signup OTP Sessions, Lockout &amp; Alias Protection:** Each signup attempt creates an isolated UUID `signupId` with a short request reference code (`refCode`) shown in both the OTP email and verification screen so concurrent signups never overwrite each other. Protected by IP + email rate limiting using **Gmail dot &amp; `+alias` normalization** (`normalizeEmailForRateLimit`) to block alias spam bypasses; **5 failed guesses** immediately invalidate and delete the OTP in Redis; timing-safe SHA-256 hash comparison; all pending Redis keys are consumed and deleted upon successful registration.
- **Instant Cross-Device Session Revocation:** `users.session_version` is embedded in Passport serialization and verified on every request in `deserializeUser`. Password resets atomically increment `session_version`, immediately invalidating all previously logged-in sessions.
- **Hardened Local &amp; State-Verified Google OAuth 2.0:** 12-round `bcrypt` hashing with strict 72-byte password cap (preventing bcrypt silent truncation and CPU DoS), `IS_VERIFIED` check, uniform login error messaging, `state: true` + `proxy: true` on `passport-google-oauth20`, verified Google email enforcement (`email_verified === true`), blocking silent OAuth auto-linking for `admin` accounts, and optional `FOUNDER_EMAIL` Jarvis-style admin welcome toast.
- **Timing-Safe Password Recovery:** 32-byte SHA-256 hashed Redis reset tokens (10-min TTL) with asynchronous email dispatch to eliminate response-time user enumeration.
- **Atomic Redis Lua Rate Limiters (`utils/redisHelpers.js`):** All auth, OTP, booking, review, and host upload rate limiters execute an atomic Lua `INCR` + `EXPIRE` script so crashes can never leave permanent lockout keys; login counters are keyed per `(IP + email)` and cleared on successful login to prevent remote account-lockout DoS.

### 3. Access Control, Headers, Input Validation & Container Hardening
- **Layered RBAC, Separation of Duties, IDOR/BOLA &amp; UUID Guards (`middlewares/auth.js`):** Router-level `isLoggedIn`, `isGuest`, `isHost`, `isAdmin` guards (strictly blocking `admin` accounts from `/bookings/*`, `/guest/*`, `/host/*`, and host upgrades, with `Admin View Only` UI cues), strict UUID validation on all dynamic route params, and ownership checks (`AND HOST_ID = ?` / `AND USER_ID = ?`) verified **before** Multer buffers uploaded files into RAM.
- **Binary Magic-Byte Image Validation (`utils/imageValidation.js`):** Inspects raw file headers (JPEG, PNG, WEBP, AVIF) in addition to Multer MIME filtering and 5 MB limits, enforces total photo caps (12 gallery / 8 room), and cleans up orphaned Cloudinary assets on upload failure or DB rollback (`destroyCloudinaryAssets`).
- **End-to-End Zod &amp; Regex Schemas (`utils/validator.js`):** Strict schemas with max lengths, enum-locked cancellation policies, strict non-rollover `YYYY-MM-DD` date checks (`bookingSchema`), verified review validation (`reviewSchema`: 1-5 integer stars + 10-1000 char comment), and angle-bracket filtering.
- **Helmet Security Headers, CSP &amp; Payload Limits (`server.js`):** Enforces strict CSP (`default-src 'self'`, `script-src 'self'`, `script-src-attr 'none'`, `frame-ancestors 'self'`, allowlisted `img-src`/`style-src`/`font-src`, production-only `upgrade-insecure-requests`), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `COOP: same-origin`, `CORP: same-origin`, `100 KB` JSON &amp; URL-encoded payload caps, and global rate limiting (`600 req / 15 min / IP`).
- **XSS, Email HTML Injection, SQL Injection &amp; Safe Error Pages:** 100% parameterized `mysql2` prepared statements (with lowercase `users` table naming for Linux MySQL compatibility), auto-escaped EJS views, `escapeHtml()` + subject header sanitization across all outbound emails (`utils/mailer.js`), early template-local initialization before rate limiting &amp; body parsing, and branded `400` / `403` / `404` / `413` / `429` / `500` error pages (`views/pages/error.ejs`) that never crash layouts or leak stack traces.
- **Container &amp; Cloud Hardening (`Dockerfile`, `.dockerignore`, `config/`):** Runs as unprivileged non-root `USER node` (`uid 1000`) on minimal `node:24-alpine`, strips `.env`, `.git`, `.github`, and `scripts/seed.js` from the image via `.dockerignore`, keeps MySQL &amp; Redis off host ports in `docker-compose.yml`, enforces TLS for cloud MySQL (`DB_SSL=true`) and Upstash Redis (`rediss://`), forces HTTPS Cloudinary URLs (`secure: true`), and stores all production secrets strictly in Azure Container Apps &amp; GitHub Secrets.

---

## 🗄️ Hospitality Database Architecture (11 Relational Tables)

| Table | Purpose |
|---|---|
| `users` | Stores guests, hosts, and administrator profiles, credentials, `IS_VERIFIED`, `is_host_verified`, `session_version` (for session revocation), and OAuth identifiers. |
| `properties` | Core stay catalogue (`hotel`, `resort`, `hostel`, `guesthouse`, `villa`, `apartment`) with geolocation, pricing, availability &amp; verification status, `verified_by_admin_user_id`, `verified_at`, `rejection_reason`, policies, and descriptions. |
| `property_images` | High-resolution property showcase galleries and exterior photographs. |
| `rooms` | Room categories, guest capacities, total room inventory counts (`TOTAL_ROOMS`), and nightly pricing tiers. |
| `room_images` | Interior room photographs and gallery thumbnails. |
| `bookings` | Reservation lifecycles tracking check-in, check-out, guest count, `rooms_count` (multi-room bookings), total amount, snapshotted `cancellation_policy`, and status (`pending`, `confirmed`, `cancelled`, `completed`). |
| `review` | Verified guest ratings, stay feedback, and property reviews linked to completed bookings. |
| `amenities` | Master catalogue of 24 property-level (`property`, 14) and room-level (`room`, 10) amenities pre-seeded by `database/init.sql`. |
| `property_amenities` | Junction table mapping property-wide amenities (`property_id` -> `properties.ID`). |
| `room_amenities` | Junction table mapping room-specific amenities (`ROOM_ID` -> `rooms.ID`). |
| `payments` | Transaction logs, currency management, payment gateways, and settlement receipts (schema ready for payment gateway integration). |

---

## 🛠️ Technology Stack

### Frontend & Client Experience
- **Templating:** EJS (Embedded JavaScript) with `express-ejs-layouts` and a shared inline SVG brand mark (`views/partials/brand-mark.ejs`)
- **Design System:** Apple-inspired minimalist mobile-first UI with **Inter** typography, full-bleed editorial homepage, translucent glass sticky navigation on the homepage &amp; clean dark glass on inner pages, Spotlight destination popover, custom frosted-glass segmented filter dropdowns, adaptive Bento photo galleries + fullscreen lightbox, frosted confirmation &amp; celebration sheets, clean trip cards, and 120fps post-paint flash toasts
- **Client Scripts:** CSP-compliant external Vanilla JavaScript (`navbar.js`, `homeMotion.js`, `listingsFilter.js`, `showGallery.js`, `signupValidate.js`, `resetPassValidate.js`, `resendOTP.js`, `bookingPrice.js`, `guestBookings.js`, `hostWelcome.js`, `hostBookings.js`, `hostNewListing.js`, `hostProperty.js`, `hostRoomForm.js`, `adminReview.js`)

### Backend Engineering
- **Runtime:** Node.js (v24 LTS Alpine / v20+, ES Modules)
- **Framework:** Express.js (v5.x) with `method-override` and `uuid`
- **Validation Engine:** **Zod** schema validation + **Regex** pattern enforcement
- **Authentication:** Passport.js (`passport-local`, `passport-google-oauth20` with `state: true` &amp; `proxy: true`), `bcrypt`
- **Session Store:** `express-session`, `connect-redis`, `ioredis`
- **Security &amp; Protection:** Custom Synchronizer-Token CSRF middleware (`middlewares/csrf.js`), `helmet`, `express-rate-limit`, atomic Redis Lua limiters, binary magic-byte image checks, `connect-flash`
- **Storage &amp; CDN:** `multer`, `cloudinary` (`secure: true`)
- **Email Engine:** Resend HTTPS API (8 unified Apple-style HTML templates with HTML escaping, header sanitization &amp; `Reply-To: support@bookstayora.in` support routing)
- **Seeding &amp; Mock Data:** `@faker-js/faker`

### Data Storage, Cloud & DevOps
- **Relational DB:** MySQL 8.0 (`mysql2` connection pool with ACID transactions, row locking &amp; `DB_SSL=true` cloud TLS) - hosted on **Azure Database for MySQL Flexible Server**
- **Cache &amp; TTL Store:** Redis 7 / **Upstash Redis** (`ioredis` with `REDIS_URL` TLS support)
- **Containerization:** **Docker** (`node:24-alpine`, non-root `USER node`), **Docker Compose** (3-service local stack with healthchecks &amp; `database/init.sql`), **Docker Hub** (private registry)
- **Cloud Hosting &amp; Edge:** **Azure Container Apps** (scale-to-zero Consumption profile) + **Cloudflare Workers** reverse proxy &amp; **Cloudflare Email Routing** (`bookstayora.in`)
- **CI/CD:** **GitHub Actions** (`.github/workflows/deploy.yml`) with Docker Buildx (`linux/amd64`) and immutable commit-SHA Azure rollouts

---

## 📂 Project Directory Structure

```text
Stayora/
├── .github/
│   └── workflows/
│       └── deploy.yml         # Automated CI/CD: Buildx -> Docker Hub (:sha + :latest) -> Azure Container Apps
├── config/                    # Service initializations & cloud integrations
│   ├── cloudinary.js          # Cloudinary SDK configuration (secure: true HTTPS URLs)
│   ├── db.js                  # MySQL connection pool (DB_PORT + optional DB_SSL TLS for cloud MySQL)
│   ├── multer.js              # Multer memory storage with MIME filter & 5 MB limit
│   ├── passport.js            # Local & state-verified Google OAuth (proxy: true) + session_version check
│   ├── redis.js               # Redis client (REDIS_URL TLS for Upstash/Azure + host/port local fallback)
│   └── session.js             # Express-session (stayora.sid, SameSite=Lax, HttpOnly) & RedisStore
├── database/
│   └── init.sql               # Complete 11-table MySQL 8 schema + 24 master amenities (auto-loaded by Docker)
├── middlewares/               # Shared Express middlewares
│   ├── auth.js                # Auth, RBAC guards (isLoggedIn, isHost, isGuest, isAdmin) & UUID helper
│   └── csrf.js                # Synchronizer-token CSRF, fail-closed Origin/Referer check & multipart allowlist
├── routes/                    # Modular Express route handlers
│   ├── authentication.js      # Auth (Signup, isolated signupId OTP + lockout, Login, OAuth, Password Recovery, POST Logout)
│   ├── listings.js            # Unified hang-proof stays discovery, O(1) cache with MySQL fallback & POST host upgrade + welcome trigger
│   ├── booking.js             # Multi-room checkout, ACID peak-occupancy engine, policy snapshotting & celebration modal trigger
│   ├── host.js                # Protected Host Dashboard (+ host welcome modal), Guest Bookings (/host/bookings), Property/Room CRUD
│   ├── admin.js               # Protected Admin Dashboard, Approve/Reject moderation & atomic host verify
│   ├── guest.js               # Protected My Bookings (+ booking confirmed modal), auto check-out sync, transactional cancel & reviews
│   └── pages.js               # Popular Destinations (/destinations), Categories (/categories) & Company/Support/Legal pages
├── scripts/                   # Utility & database scripts
│   ├── migrate-security.js    # Idempotent migration adding bookings.cancellation_policy, users.session_version & bookings.rooms_count
│   └── seed.js                # Seeds 2,000 properties, rooms, users & 3,000 reviews (blocked in production)
├── utils/                     # Reusable utilities and validators
│   ├── cancellationPolicy.js  # Safe date/timestamp helpers & multi-tier refund eligibility engine
│   ├── cloudinaryUpload.js    # Streams Multer buffers to Cloudinary CDN + rollback cleanup helper
│   ├── imageValidation.js     # Binary magic-byte validator for JPEG, PNG, WEBP & AVIF buffers
│   ├── mailer.js              # 8 Apple-style HTML-escaped emails via Resend (OTP, booking, cancel, reset, alert, approve, reject, host welcome)
│   ├── redisHelpers.js        # Atomic Lua INCR+EXPIRE rate limiter & O(1) listings/categories/destinations cache invalidation
│   └── validator.js           # Zod & regex schemas for auth, signupId OTP, multi-room bookings, reviews, properties, rooms & admin
├── public/                    # Static assets
│   ├── css/                   # Modular mobile-first stylesheets (navbar, home, listings, show, booking, guest, host, admin, pages, auth, footer)
│   ├── images/                # Official Stayora SVG marks (favicon, logo-mark, readme-hero, readme-footer) & 8 curated architectural photos
│   └── js/                    # External CSP-safe scripts (navbar, homeMotion, listingsFilter, showGallery, signupValidate, resetPassValidate, resendOTP, bookingPrice, guestBookings, hostWelcome, hostBookings, host*, adminReview)
├── views/                     # EJS template views (all state-changing forms include hidden _csrf tokens)
│   ├── admin/                 # Admin Portal views (dashboard.ejs, show.ejs)
│   ├── auth/                  # Auth views (login, signup, enter-otp, forgot-password, reset-password)
│   ├── bookings/              # Room checkout view (new.ejs) with submit loading spinner
│   ├── guest/                 # My Bookings view (dashboard.ejs) with Booking Confirmed, Cancel & Verified Review Modals
│   ├── host/                  # Host Portal views (dashboard w/ Host Welcome Modal, bookings, new, show, edit, rooms/new, rooms/edit)
│   ├── layouts/               # Master layout (boilerplate.ejs) with shared SVG glass refraction defs
│   ├── listings/              # Stays catalog & property detail views (listings.ejs, show.ejs)
│   ├── pages/                 # Editorial info, discovery, legal & error views (about, categories, contact, destinations, error, help, privacy, terms)
│   ├── partials/              # Reusable components (brand-mark.ejs, navbar.ejs, footer.ejs)
│   └── index.ejs              # Flagship editorial homepage
├── Dockerfile                 # Production node:24-alpine container (non-root USER node, layer-cached npm ci --omit=dev)
├── .dockerignore              # Strips .env, .git, .github, node_modules, README & seed scripts from container builds
├── docker-compose.yml         # Local 3-service stack (mysql:8.0 + redis:7-alpine + app) with healthchecks & named volumes
├── .env.example               # Example environment configuration (local + cloud TLS variables)
├── .gitignore                 # Git ignore patterns (node_modules, .env)
├── server.js                  # Application entry point, GET /health probe, security pipeline, 404/500 handlers & graceful shutdown
├── package.json
└── README.md
```

---

## ⚙️ Getting Started

### 1. Clone the repository & configure `.env`
```bash
git clone https://github.com/priyanshu23216/stayora.git
cd stayora
cp .env.example .env
```

Configure your credentials inside `.env` (supports both local Docker/bare-metal and cloud TLS deployments):
```env
PORT=8080
NODE_ENV=development
TRUST_PROXY=0
APP_URL=http://localhost:8080
SESSION_SECRET=your_super_secret_session_key_min_16_chars

# Optional founder greeting email
FOUNDER_EMAIL=

# MySQL Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=STAYORA
# Set DB_SSL=true for cloud MySQL (Azure Database for MySQL, Aiven, etc.)
DB_SSL=false

# Redis Configuration (set REDIS_URL for cloud Redis like Upstash/Azure, or use host/port locally)
REDIS_URL=
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_TLS=false

# Google OAuth 2.0 Credentials
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:8080/authenticate/google/callback

# Resend Transactional Email API
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=Stayora <noreply@bookstayora.in>
SUPPORT_EMAIL=support@bookstayora.in

# Cloudinary Storage
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

### Option A: Run with Docker Compose (Recommended - One Command)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with Compose v2)

Start MySQL 8.0 (auto-initialized with `database/init.sql` - all 11 tables + 24 amenities), Redis 7, and the Stayora app on an isolated private network:
```bash
docker compose up --build -d
```

Verify health and open the app:
```bash
curl http://localhost:8080/health
# {"status":"ok"}
```
Open **`http://localhost:8080`** in your browser.

```bash
# View live application logs
docker compose logs -f app

# Stop containers (preserves MySQL & Redis named volumes)
docker compose down

# Stop and reset volumes completely
docker compose down -v
```

---

### Option B: Run Locally with Node.js

**Prerequisites:** [Node.js](https://nodejs.org/) (v20+ / v24 LTS), [MySQL Server](https://www.mysql.com/) (v8.0+), and [Redis Server](https://redis.io/)

```bash
# 1. Install dependencies
npm install

# 2. Initialize the 11-table schema & 24 amenities
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS STAYORA;"
mysql -u root -p STAYORA < database/init.sql

# 3. Ensure security columns exist (safe & idempotent for existing DBs)
node scripts/migrate-security.js

# 4. (Optional - Development Only) Seed 2,000 properties, 101 users & 3,000 reviews
#    Shared seed password: Stayora@123 | Admin: admin@stayora.dev
#    (Refuses to run when NODE_ENV=production.)
node scripts/seed.js

# 5. Start the server
npx nodemon server.js   # Development with hot-reload
node server.js          # Production start
```
Open **`http://localhost:8080`** (or your configured `PORT`) in your browser.

---

### Automated CI/CD Deployment (GitHub Actions -> Azure)

Every push to `main` (or manual `workflow_dispatch`) triggers [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):
1. Checks out the repository and sets up Docker Buildx.
2. Builds the production `linux/amd64` image from `Dockerfile` and pushes both `:${{ github.sha }}` (immutable rollback tag) and `:latest` to Docker Hub.
3. Authenticates to Microsoft Azure via Service Principal (`azure/login@v2`) and rolls out a zero-downtime revision on Azure Container Apps (`az containerapp update`).

Configure these 3 repository secrets under **GitHub -> Settings -> Secrets and variables -> Actions**:
- `DOCKERHUB_USERNAME` - Docker Hub username
- `DOCKERHUB_TOKEN` - Docker Hub Personal Access Token (Read &amp; Write)
- `AZURE_CREDENTIALS` - Azure Service Principal JSON scoped to the deployment Resource Group

---

## 🚦 API & Route Specifications

> All authenticated state-changing `POST`, `PUT`, `PATCH`, and `DELETE` endpoints verify **both** matching `Origin`/`Referer` === `Host` **and** a valid Redis-backed session CSRF token (`_csrf` form field or `X-CSRF-Token` header). Pre-auth `POST` endpoints (login, signup, OTP, password recovery) verify `Origin`/`Referer` === `Host` (fail-closed). `GET` requests never mutate state and never generate sessions or CSRF tokens.

### Core, Health, Categories, Company & Legal Pages (`/`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Lightweight liveness/readiness probe returning `200 { status: "ok" }`. Mounted before rate limiting and sessions for Azure Container Apps and Docker healthchecks. |
| `GET` | `/` | Renders the Stayora flagship editorial landing page (`views/index.ejs`) with clean display typography, curated architectural showcases, and GPU scroll motion (`homeMotion.js`). |
| `GET` | `/destinations` | Renders Popular Destinations showcase (`views/pages/destinations.ejs`) backed by 10-minute Redis caching (`destinations:popular`), automatically invalidated on property/room CRUD, moderation, and review updates. |
| `GET` | `/categories` | Renders property categories showcase backed by 10-minute Redis caching (`categories:all`). |
| `GET` | `/about` | Renders About Stayora, vision, and Founder &amp; CEO profile. |
| `GET` | `/contact` | Renders Contact Us page with support phone and email details. |
| `GET` | `/help` | Renders Help Centre with support categories and FAQ accordion. |
| `GET` | `/privacy` | Renders Privacy Policy page. |
| `GET` | `/terms` | Renders Terms &amp; Conditions page. |

### Stays Discovery, Details & Host Onboarding (`/listings`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/listings` | Displays paginated approved stays (12 per page) with any combination of `city`, `type`, `price`, `sort` (`Low to High`, `High to Low`, `Top Rated`), and `page` params. HPP-safe, bounds-clamped, backed by O(1) versioned Redis caching (`listings:v*`) with graceful MySQL fallback. |
| `GET` | `/listings/update/host` | Read-only redirect route (`isLoggedIn`). Never mutates DB on `GET`; prompts logged-out visitors to log in or redirects existing hosts/admins safely. |
| `POST` | `/listings/update/host` | Protected (`isLoggedIn` + CSRF). Upgrades a `guest` account's `ROLE` to `host` (blocks `admin` downgrade), sets a one-time `hostWelcome` session flag for the onboarding modal, dispatches a non-blocking `sendHostWelcomeEmail`, and redirects to `/host/dashboard`. |
| `GET` | `/listings/:id` | UUID-validated property detail page (`views/listings/show.ejs`) with adaptive Bento photo gallery, fullscreen photo lightbox (`showGallery.js`), host details, amenities, room tiers, star-rated reviews, and 10-minute Redis caching (`property:${id}`). |

### Host Dashboard, Property & Room CRUD (`/host`)
All `/host/*` routes are protected by `isLoggedIn` + `isHost` RBAC middleware, enforce `HOST_ID = req.user.ID` ownership checks (before Multer file buffering), and rate-limit uploads.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/host/dashboard` | Displays all properties listed by the logged-in host (newest first) with status badges, upcoming guest bookings badge, `+ New Listing` CTA, and consumes the one-time **Welcome to Stayora Hosting** onboarding modal (`hostWelcome.js`) for newly upgraded hosts. |
| `GET` | `/host/bookings` | Displays all guest reservations across the logged-in host's properties with auto check-out completion sync, 4 KPI cards (All, Upcoming &amp; Ongoing, Completed, Earned Revenue), segmented status tabs, IDOR-safe property filter dropdown, guest contact details, policy snapshots, and 10-per-page pagination. |
| `GET` | `/host/listings/new` | Renders the multipart form to create a new property with property-level amenities. |
| `POST` | `/host/listings` | Rate-limited, CSRF-verified, Zod-validated (`newListingSchema`), binary magic-byte checked, streams cover &amp; gallery images to Cloudinary (with rollback cleanup), inserts property + images + amenities (`verification_status = 'pending'`). |
| `GET` | `/host/listings/:propertyId` | **View More** page showing full property details, rejection reason banner (if rejected), gallery, amenities, Edit/Delete actions, and all nested rooms. |
| `GET` | `/host/listings/:propertyId/edit` | Renders the pre-filled multipart edit form for a host's property. |
| `PUT` | `/host/listings/:propertyId` | Ownership checked pre-Multer, CSRF-verified, validates `editListingSchema` + magic bytes + 12-image gallery cap, re-syncs room stats, resets `verification_status` to `'pending'` on material content edits or rejected listings, and bumps O(1) Redis cache version. |
| `DELETE` | `/host/listings/:propertyId` | Locks rooms `FOR UPDATE`; blocks deletion if active upcoming bookings exist (`CHECK_OUT_DATE >= CURDATE()`); otherwise deletes child records and property in a transaction and invalidates cache. |
| `GET` | `/host/listings/:propertyId/rooms/new` | Renders the multipart form to add a new room type with room-level amenities. |
| `POST` | `/host/listings/:propertyId/rooms` | Ownership checked pre-Multer, CSRF-verified, validates `roomSchema` + magic bytes, uploads up to 4 room photos, auto-syncs `properties` stats, and invalidates cache. |
| `GET` | `/host/listings/:propertyId/rooms/:roomId/edit` | Renders the pre-filled multipart edit form for a specific room. |
| `PUT` | `/host/listings/:propertyId/rooms/:roomId` | Locks room `FOR UPDATE`, blocks reducing `TOTAL_ROOMS` or `CAPACITY` below active upcoming bookings, enforces 8-image room cap, updates room + amenities, re-syncs stats, and invalidates cache. |
| `DELETE` | `/host/listings/:propertyId/rooms/:roomId` | Locks room `FOR UPDATE`, blocks deletion if active upcoming bookings exist, safely removes linked records in a single transaction connection, re-syncs `properties` stats (marking unavailable if 0 rooms remain), and invalidates cache. |

### Admin Moderation Portal (`/admin`)
All `/admin/*` routes are protected by `isLoggedIn` + `isAdmin` RBAC middleware and UUID param validation.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/dashboard` | Displays 4 KPI summary cards (`Pending Review`, `Approved Stays`, `Rejected Stays`, `Total Bookings`), segmented tabs (`All`, `Pending`, `Approved`, `Rejected`), and 12-per-page pagination. |
| `GET` | `/admin/listings/:propertyId` | Full moderation review page showing photos, description, specs, host details with verified badge toggle, and all nested rooms. |
| `PATCH` | `/admin/listings/:propertyId/approve` | Verifies at least 1 bookable room exists, marks property `approved`, records admin ID &amp; timestamp, invalidates property + O(1) listings caches, and emails the host (`sendPropertyApprovedEmail`). |
| `PATCH` | `/admin/listings/:propertyId/reject` | Validates `rejectionReason` (`rejectPropertySchema`), marks property `rejected`, warns admin if upcoming guest bookings exist, invalidates caches, and emails the host (`sendPropertyRejectedEmail`). |
| `PATCH` | `/admin/hosts/:hostId/verify` | Atomically toggles `users.is_host_verified` (`1` <-> `0`) in SQL and clears that host's cached property detail pages. |

### Room Booking Engine (`/bookings`)
All `/bookings/*` routes are protected by `isLoggedIn` + `isGuest` (accessible to guests and hosts) and UUID validation.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/bookings/new/:roomId` | Validates room &amp; property status, prevents host self-booking, and renders the multi-room booking checkout page (`views/bookings/new.ejs`) with live price calculation (`nights × price × roomsCount`), double-submit lock, and submit loading spinner. |
| `POST` | `/bookings/new/:roomId` | Rate-limited, CSRF-verified, Zod-validated (`bookingSchema`, `roomsCount`, scaled max guests `CAPACITY × roomsCount`, max 60 nights, max 365 days advance, max 15 active bookings/user, 2-min duplicate-submit guard). Executes MySQL transaction with `SELECT ... FOR UPDATE`, computes **peak nightly occupancy** across `rooms_count`, snapshots `cancellation_policy`, commits booking, dispatches non-blocking confirmation email, sets the one-time `bookingConfirmed` session summary, and redirects to `/guest/dashboard`. |

### My Bookings & Cancellations (`/guest`)
All `/guest/*` routes are protected by `isLoggedIn` + `isGuest` (guests &amp; hosts only; admin accounts blocked) and enforce `USER_ID = req.user.ID` ownership checks.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/guest/dashboard` | Auto-syncs past confirmed stays to `completed` (using consistent local timestamps), consumes the one-time **Booking Confirmed** celebration sheet (if redirected from checkout), fetches KPI summary cards, segmented tabs, 10-per-page paginated bookings, `Ongoing` stay detection, and refund eligibility using each booking's snapshotted policy. |
| `PATCH` | `/guest/bookings/:bookingId/cancel` | UUID-validated &amp; CSRF-verified. Locks booking `FOR UPDATE` (`USER_ID = req.user.ID`), verifies `now < checkIn`, calculates exact refund % and `₹` amount from the snapshotted policy, atomically marks `cancelled`, releases room inventory immediately, and sends an itemized cancellation email. |
| `POST` | `/guest/bookings/:bookingId/review` | Rate-limited (10/15 min), CSRF-verified, UUID &amp; Zod-validated (`reviewSchema`: 1-5 stars + 10-1000 char comment). Enforces booking ownership (`USER_ID = req.user.ID`), `completed`-only status, 1 final review per booking (`UNIQUE KEY`), saves to `review`, and invalidates property &amp; listings caches immediately. |

### Authentication & Account Recovery (`/authenticate`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/authenticate/login` | Renders user sign-in portal (zero session/CSRF token created on `GET`). |
| `POST` | `/authenticate/login/verify` | Origin/Referer verified; authenticates via local strategy with atomic Redis IP &amp; `(IP + email)` rate limiting (cleared on success), generates `req.session.csrfToken` once on login, and triggers optional Jarvis founder toast (`FOUNDER_EMAIL`). |
| `GET` | `/authenticate/signup` | Renders guest registration form with scoped client-side validation (`signupValidate.js`). |
| `POST` | `/authenticate/signup/add` | Rate-limited (with Gmail dot/`+alias` normalization) &amp; Origin/Referer verified; validates via `signupSchema` (max 72-byte password), creates an isolated UUID `signupId` + short `refCode`, sends 6-digit OTP (10-min TTL), and caches pending signup in Redis. |
| `POST` | `/authenticate/signup/verify-otp` | IP rate-limited &amp; Origin/Referer verified; validates `signupId` + 6-digit `otp`, performs timing-safe SHA-256 check with **5-attempt lockout** (invalidates OTP in Redis), consumes/deletes all OTP Redis keys, creates verified user, establishes session, and generates `req.session.csrfToken`. |
| `POST` | `/authenticate/signup/resend-otp` | IP + normalized-email rate-limited (max 3/15 min), Zod-validated (`signupIdValidator`) &amp; Origin/Referer verified; issues a fresh OTP for the same `signupId` &amp; `refCode` and resets failed-attempt counter. |
| `GET` | `/authenticate/google` | Triggers Google OAuth 2.0 consent flow with Passport `state: true` CSRF protection. |
| `GET` | `/authenticate/google/callback` | Validates OAuth `state`, verifies Google email (`email_verified === true`), blocks silent admin auto-linking, establishes session, and generates `req.session.csrfToken`. |
| `GET` | `/authenticate/forgot-password` | Renders password recovery request form. |
| `POST` | `/authenticate/forgot-password/submit` | Atomic IP + normalized-email rate-limited &amp; Origin/Referer verified; generates SHA-256 hashed 32-byte Redis token (10-min TTL) and dispatches email asynchronously (preventing timing enumeration). |
| `GET` | `/authenticate/forgot-password/:token` | Rate-limited; validates 64-hex token format &amp; Redis TTL and renders reset-password form (or redirects cleanly to `/authenticate/forgot-password`). |
| `POST` | `/authenticate/reset-password/:token` | Rate-limited &amp; Origin/Referer verified; updates `bcrypt` hash, **increments `users.session_version`** to revoke all active sessions, deletes reset token, and emails a security alert. |
| `POST` | `/authenticate/logout` | Protected (`isLoggedIn` + Origin/Referer + CSRF-token verified); logs out via Passport 0.7 (regenerating &amp; clearing the old Redis session) and flashes confirmation. |

---

## 📈 Hospitality Engineering Roadmap

- [x] Comprehensive 11-table relational database architecture (`database/init.sql`) with foreign key integrity, 24 master amenities, `rooms_count`, booking policy snapshots, and `session_version` tracking
- [x] Redis-backed session store (`connect-redis` + `ioredis`) with `REDIS_URL` cloud TLS support, `stayora.sid` (`HttpOnly`, `SameSite: "lax"`), and graceful MySQL fallback on cache outages
- [x] Synchronizer-token CSRF protection (`middlewares/csrf.js`) with zero `GET` session/token generation, login-time token issuance, fail-closed `Origin`/`Referer` + proxy `X-Forwarded-Host` verification, `Referrer-Policy: strict-origin-when-cross-origin`, and strict multipart route allowlist
- [x] Crash-proof `400` / `403` / `404` / `413` / `429` / `500` error handling with early template-local initialization, `100 KB` payload limits, and stress-tested concurrency &amp; race-condition resilience
- [x] Local authentication with 12-round `bcrypt` (72-byte cap), isolated per-signup UUID `signupId` + `refCode` OTP sessions with 5-attempt lockout, Gmail dot/`+alias` rate-limit normalization, and Redis cleanup
- [x] State-verified Google OAuth 2.0 (`state: true`, `proxy: true`) live in production with admin auto-link protection
- [x] End-to-end password recovery with SHA-256 hashed Redis tokens, async email dispatch, cross-device session invalidation, and security alert emails
- [x] Atomic Redis Lua rate limiters &amp; O(1) versioned listings cache invalidation (zero blocking `KEYS *`)
- [x] Zod + Regex validation schemas across auth, bookings, properties, rooms, and admin moderation
- [x] Binary magic-byte image validation (`utils/imageValidation.js`), Cloudinary HTTPS CDN pipeline (`secure: true`), total photo caps, and rollback asset cleanup
- [x] Unified Apple-style transactional email system (`utils/mailer.js`) - 8 HTML-escaped templates via Resend API with `Reply-To: support@bookstayora.in` routing on booking &amp; hosting emails
- [x] Unified, hang-proof, HPP-safe stays discovery (`/listings`) with Spotlight navbar search, custom frosted-glass filter dropdowns (`listingsFilter.js`), and URL-encoded pagination
- [x] Adaptive Bento photo gallery &amp; fullscreen photo lightbox (`showGallery.js`) across property and room images
- [x] Real-time peak-nightly-occupancy **multi-room** booking engine (`/bookings/new/:roomId`) with MySQL ACID transactions, `FOR UPDATE` locking, stay-length bounds, checkout submit spinner, and one-time **Booking Confirmed** celebration sheet
- [x] CSRF-protected Guest-to-Host role upgrade flow (`POST /listings/update/host`) with admin downgrade guard, one-time **Welcome to Stayora Hosting** modal (`hostWelcome.js`), and non-blocking `sendHostWelcomeEmail`
- [x] Host dashboard (`/host/dashboard`) &amp; Property/Room CRUD with post-approval re-moderation and active-booking protection
- [x] Admin moderation portal (`/admin/dashboard`) with 0-room approval guard, Zod-validated rejection reasons, atomic Verified Host badge toggling, and strict admin separation of duties
- [x] My Bookings dashboard (`/guest/dashboard`) with clean trip cards, frosted-glass Cancel Booking sheet, policy-snapshotted cancellations, `FOR UPDATE` atomic cancel, and auto check-out sync
- [x] Host bookings management (`/host/bookings`) with KPI revenue tracking, auto check-out sync, status tabs, IDOR-safe property filter, guest contacts, and deterministic pagination
- [x] Verified guest review and rating submission system (`POST /guest/bookings/:bookingId/review`) with completed-stay enforcement, 1-review-per-booking guarantee, frosted star rating modal, and instant cache refresh
- [x] Popular Destinations showcase (`/destinations`) with 10-minute Redis caching (`destinations:popular`) and automatic invalidation across all property, room, moderation &amp; review updates
- [x] Custom Stayora SVG brand identity (`brand-mark.ejs`, `favicon.svg`, `logo-mark.svg`) &amp; modern minimalist UI polish across homepage (`homeMotion.js`), navbar, filters, listings, show, checkout, bookings, and flash notifications
- [x] Production Docker containerization (`Dockerfile` on `node:24-alpine` with non-root `USER node`, `.dockerignore`, 3-service `docker-compose.yml` with healthchecks &amp; `database/init.sql`)
- [x] Live production cloud deployment at [bookstayora.in](https://bookstayora.in) on Azure Container Apps, Azure Database for MySQL 8.0 (SSL), Upstash Redis (TLS), and Cloudflare Workers edge proxy with `GET /health` probe &amp; graceful `SIGTERM`/`SIGINT` shutdown
- [x] Automated GitHub Actions CI/CD pipeline (`.github/workflows/deploy.yml`) with Docker Buildx, immutable commit-SHA Docker Hub tagging, and zero-downtime Azure Container Apps rollouts
- [x] Production-guarded seeding script (`scripts/seed.js`) &amp; idempotent schema migration script (`scripts/migrate-security.js`)
- [ ] Payment gateway integration (Razorpay / Stripe with signed webhook verification &amp; pending hold TTL)
- [ ] Soft-deletes (`deleted_at`) &amp; immutable `admin_audit_logs` table

---

<div align="center">

  <!-- Custom Self-Hosted Animated Stayora Footer (Official Stayora Logo Mark) -->
  <img width="100%" src="./public/images/readme-footer.svg" alt="Stayora - Your Stay, Simplified." />

  <br/><br/>

  <p>
    © 2026 <strong>Stayora</strong> · Live at <a href="https://bookstayora.in" target="_blank"><strong>bookstayora.in</strong></a> · Founder &amp; Developer: <a href="https://github.com/priyanshu23216" target="_blank"><strong>Priyanshu Singh</strong></a>
  </p>

</div>
