<div align="center">

  <img width="100%" src="./public/images/readme-hero.svg" alt="Stayora - Curated Stays. Zero Guesswork." />

  <br/><br/>

  <p>
    <a href="https://bookstayora.in" target="_blank"><img src="https://img.shields.io/badge/Live-bookstayora.in-1B4D7E?style=for-the-badge&logo=cloudflare&logoColor=FFFFFF" alt="Live at bookstayora.in"></a>
    <img src="https://img.shields.io/badge/Node.js-24%20LTS-1F1B16?style=for-the-badge&logo=nodedotjs&logoColor=339933" alt="Node.js 24 LTS">
    <img src="https://img.shields.io/badge/Express-5-1F1B16?style=for-the-badge&logo=express&logoColor=F7F4EE" alt="Express 5">
    <img src="https://img.shields.io/badge/MySQL-8.0-1F1B16?style=for-the-badge&logo=mysql&logoColor=4479A1" alt="MySQL 8.0">
    <img src="https://img.shields.io/badge/Redis-TLS-1F1B16?style=for-the-badge&logo=redis&logoColor=FF4438" alt="Redis">
    <img src="https://img.shields.io/badge/Docker-Azure-1F1B16?style=for-the-badge&logo=docker&logoColor=2496ED" alt="Docker & Azure">
  </p>

  <p>
    <strong>Stayora</strong> is a full-stack hospitality marketplace live at <a href="https://bookstayora.in" target="_blank"><strong>bookstayora.in</strong></a> connecting travelers, hosts, and admins with race-safe multi-room bookings, curated discovery, and defense-in-depth security.
  </p>

</div>

---

## Core Features

- **Curated Discovery & Maps:** Paginated stays directory (`/listings`), interactive map view, wishlists, recently viewed stays, quick destination search, frosted-glass filters, adaptive Bento photo galleries, and fullscreen lightbox.
- **Multi-Room Booking Engine:** MySQL ACID transactions with `SELECT ... FOR UPDATE` row locks, peak nightly occupancy checks, snapshotted cancellation policies, live pricing, and instant confirmation sheets.
- **Guest Portal (`/guest/dashboard`):** Live trip status (`Upcoming`, `Ongoing`, `Completed`, `Cancelled`), auto check-out sync, policy-aware self-cancellations with refund breakdown, and one-time verified guest reviews.
- **Host Portal (`/host`):** Full property and room CRUD with Cloudinary galleries, post-approval re-moderation, active-booking guards, and a Guest Bookings console with earned revenue KPIs.
- **Admin Moderation (`/admin`):** Role-separated moderation queue (`Pending`, `Approved`, `Rejected`), 0-room approval guard, rejection reasons with host email alerts, and Verified Host badge toggling.
- **Transactional Emails:** 8 HTML-escaped email templates via Resend (`noreply@bookstayora.in`, `Reply-To: support@bookstayora.in`) covering OTPs, bookings, cancellations, password resets, host welcome, and approvals.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | EJS (`express-ejs-layouts`), Vanilla JS (CSP-safe), Warm Limestone UI (`Newsreader`, `Instrument Sans`, `IBM Plex Mono`) |
| **Backend** | Node.js 24 LTS (ESM), Express 5, Zod, Passport.js (Local + Google OAuth 2.0), Multer |
| **Database & Cache** | MySQL 8.0 (11-table relational schema, `mysql2` pool), Upstash Redis (`ioredis` + `connect-redis`, O(1) versioned cache with MySQL fallback) |
| **Media & Email** | Cloudinary HTTPS CDN (magic-byte verified uploads), Resend HTTPS API |
| **Infrastructure** | Docker (`node:24-alpine`, non-root), Azure Container Apps, Azure MySQL Flexible Server, Cloudflare Workers, GitHub Actions CI/CD |

---

## Security Highlights

- **CSRF & Sessions:** Redis sessions (`stayora.sid`, `HttpOnly`, `SameSite=Lax`), zero session/token creation on `GET`, login-time 256-bit synchronizer `_csrf` tokens (`timingSafeEqual`), and fail-closed `Origin`/`Referer` checks.
- **Auth Hardening:** 12-round `bcrypt` (72-byte cap), isolated per-signup UUID OTPs with 5-attempt lockout and Gmail alias normalization, state-verified Google OAuth 2.0, and instant session revocation via `users.session_version`.
- **Rate Limits & Validation:** Atomic Redis Lua rate limiters, Zod schemas across all mutations, binary magic-byte image checks (JPEG/PNG/WEBP/AVIF), strict Helmet CSP, and 100% parameterized SQL queries.
- **RBAC & Separation of Duties:** Strict `isGuest`, `isHost`, and `isAdmin` guards with UUID param validation and pre-upload ownership checks.

---

## Quick Start

```bash
git clone https://github.com/priyanshu23216/stayora.git
cd stayora
cp .env.example .env
```

Fill in your credentials in `.env` (see [`.env.example`](./.env.example)), then run with **Docker Compose** (recommended):

```bash
docker compose up --build -d
curl http://localhost:8080/health   # {"status":"ok"}
```

Or run **locally with Node.js** (requires Node 20+, MySQL 8+, Redis 7+):

```bash
npm install
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS STAYORA;"
mysql -u root -p STAYORA < database/init.sql
node scripts/migrate-security.js
npx nodemon server.js
```

> Development only: `node scripts/seed.js` seeds sample properties, users, and reviews (automatically blocked in `NODE_ENV=production`).

---

## Project Structure

```text
Stayora/
├── .github/workflows/deploy.yml   # Docker Buildx -> Docker Hub -> Azure Container Apps
├── config/                        # MySQL, Redis, Passport, Session, Multer, Cloudinary
├── database/init.sql              # 11-table MySQL 8 schema + 24 master amenities
├── middlewares/                   # RBAC auth guards & synchronizer-token CSRF
├── routes/                        # auth, listings, booking, guest, host, admin, pages
├── utils/                         # Zod validators, cancellation engine, mailer, Redis Lua, uploads
├── public/                        # Modular CSS (stayora-system, stayora-map, ...), JS & assets
├── views/                         # EJS layouts, partials & role portals
├── Dockerfile & docker-compose.yml
└── server.js                      # App entry, /health probe, security pipeline & graceful shutdown
```

---

<div align="center">

  <img width="100%" src="./public/images/readme-footer.svg" alt="Stayora - Your Stay, Simplified." />

  <br/><br/>

  <p>
    © 2026 <strong>Stayora</strong> ·
    <a href="https://bookstayora.in" target="_blank">bookstayora.in</a> ·
    <a href="https://www.linkedin.com/company/bookstayora" target="_blank">LinkedIn</a> ·
    <a href="https://www.instagram.com/bookstayora" target="_blank">Instagram</a> ·
    <a href="https://github.com/priyanshu23216" target="_blank">Priyanshu Singh</a>
  </p>

</div>
