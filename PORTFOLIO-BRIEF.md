# Portfolio brief: ACBF — Marketing Site, Member Portal & Awards Voting Platform

Prepared 2026-11-20 from `acbf-org` at commit `ceca442e`. Cleared for public use: yes (cleared client work).

## Suggested project fields
title: ACBF — Marketing Site, Member Portal & Awards Voting Platform
organisation: African Christian Business Fellowship
subtitle: Public web platform, role-based member/admin portal, and self-hosted awards voting API for acbf.org.za
summary: A full-stack web platform for the African Christian Business Fellowship combining a public marketing site, a Firebase-backed member and admin portal, and a self-hosted Node.js awards voting system. Built to run on Docker Compose behind nginx with SQLite-backed vote integrity and transactional email notifications.
deploymentStatus: Live
technologies: [React, Vite, Tailwind CSS, Framer Motion, React Router, TanStack React Query, React Hook Form, Zod, Firebase Authentication, Cloud Firestore, Node.js, SQLite, nginx, Docker, Docker Compose, Resend, GitHub Actions]
aiRelated: false
note: Built and deployed as a solo end-to-end client project; all 98 non-merge commits are by Theophilus Chinomona.

## What it is
This repository powers the web presence, member portal, admin dashboard, and annual awards voting platform for `acbf.org.za` (`README.md`, `src/App.jsx`). On the frontend, it is a React 18 and Vite single-page application styled with Tailwind CSS, featuring lazy-loaded public pages, member registration and dashboards, and admin management views (`package.json`, `src/App.jsx`, `AGENTS.md`). On the backend, it pairs Firebase Authentication and Cloud Firestore with an internal Node 22 HTTP API that handles awards voting, admin invitation workflows, and Resend email notifications (`README.md`, `functions/src/api/app.js`, `functions/package.json`).

## Problem and users
The platform serves three user groups: public visitors and awards voters, registered organisation members, and site administrators (`src/App.jsx`, `md files/WEBSITE-OVERVIEW-AND-PLANS.md`). It provides a public showcase for the organisation's mission, blog, member directory, and contact/membership forms, while giving admins a centralized dashboard to review submissions, manage user roles, and monitor awards results without manual database edits (`src/App.jsx`, `md files/WEBSITE-OVERVIEW-AND-PLANS.md`, `functions/src/api/app.js`). For the 2026 ACBF Awards, the system replaced public nominations with a rate-limited, single-vote-per-category-per-browser voting flow (`docs/awards-voting-release.md`, `functions/src/awards/sqliteStore.js`, commit `7e6cdb7f`).

## My contribution
Based on `git shortlog -sn --no-merges HEAD` and user confirmation that all four author identities belong to them:
- `Theophilus Chinomona` (89 commits)
- `TheophilusChinomona` (5 commits)
- `OpenClaw Coding Director` (3 commits)
- `TheophilusChinomoma` (1 commit)

Total: 98 of 98 non-merge commits (out of 117 total commits from 2025-11-12 to 2026-11-18).

## How it works (principle level)
1. **Frontend SPA & Routing (`src/App.jsx`, `Dockerfile`)**: A Vite-built React 18 SPA is served by an `nginx:alpine` container. Public pages, member routes (`ProtectedRoute`), and admin routes (`AdminProtectedRoute`) are code-split with `React.lazy` and `Suspense`.
2. **Reverse Proxy & Trust Boundary (`nginx.conf`, `docker-compose.yml`)**: `nginx` serves static assets and proxies `/api/` requests to the internal `api` container (`acbf-voting-api:3001`), which exposes no public ports. `nginx` resolves the real visitor IP from Cloudflare's `CF-Connecting-IP` header only when arriving from the configured `ACBF_TRUSTED_PROXY_CIDR`, and overwrites `X-ACBF-Client-IP` before forwarding to the API.
3. **Internal Node 22 API (`functions/src/api/app.js`, `functions/src/awards/sqliteStore.js`)**: The Node 22 service enforces exact-origin checks, 16 KiB body caps, and strict field allowlists. Award votes are recorded in a local SQLite database (`node:sqlite`) on a persistent Docker volume (`awards-data`) using `BEGIN IMMEDIATE` transactions, while the awards catalogue is loaded from an exported JSON snapshot.
4. **Firebase & Notifications (`README.md`, `functions/src/notifications/`, `firestore.rules`)**: Firebase Authentication and Cloud Firestore remain the source of truth for users, roles, blog/site content, and form submissions, while the Node API sends admin email alerts for contact and membership forms via Resend.
5. **CI & Deployment (`.github/workflows/ci.yml`, `docker-compose.yml`)**: GitHub Actions runs unit tests, Firestore emulator tests, ESLint, Compose config validation, and Docker image smoke tests on push/PR to `main`. Production deployments are built from `docker-compose.yml` via Dokploy on push to `main` (`README.md`, `AGENTS.md`).

## Decisions and challenges
1. **Migrating from Firebase Cloud Functions to a self-hosted Node 22 API (`Dockerfile.api`, `functions/src/api/app.js`, commits `486e84c1`, `c70a596f`)**: Separated voting and admin invitation domain logic from Firebase callable transports into an internal HTTP API behind `nginx` at `/api/v1/`. This avoided upgrading Firebase to the Blaze billing plan while keeping Firebase Auth and Firestore in place.
2. **Moving awards voting from Firestore transactions to `node:sqlite` (`functions/src/awards/sqliteStore.js`, commits `1cd7e0f3`, `185bf803`, `30e77113`)**: Recorded votes in SQLite using `BEGIN IMMEDIATE` transactions so voting never depends on Firestore quota, concurrent or retried submissions cannot double-count, and vote totals are derived directly from the votes table alongside a JSON catalogue snapshot and `VACUUM INTO` backups.
3. **Preserving real visitor IPs for rate limiting behind Cloudflare and Dokploy/Traefik (`nginx.conf`, commit `44b60175`)**: Because Docker rewrites inbound source addresses to the proxy bridge gateway, every visitor initially shared one rate-limit bucket. Configured `nginx` with `set_real_ip_from ${ACBF_TRUSTED_PROXY_CIDR}` and `real_ip_header CF-Connecting-IP`, and overwrote `X-ACBF-Client-IP` so callers cannot spoof their rate-limit identity.
4. **Preventing Docker DNS collisions on a shared proxy network (`docker-compose.yml`, `nginx.conf`, commit `062bab61`)**: Because the frontend container shares `dokploy-network` with other stacks that may also name a service `api`, assigned the backend a stack-unique network alias (`acbf-voting-api`) and configured `nginx` with Docker's embedded DNS resolver (`127.0.0.11`) so recreated containers are picked up without stale IP caching.
5. **Enforcing JSON error contracts and container security boundaries (`nginx.conf`, `Dockerfile.api`, `.github/workflows/ci.yml`, commit `62f9cf44`)**: Configured `nginx` to intercept `413` and `502`/`503`/`504` errors on `/api/` so API callers never receive SPA HTML on backend failure, and added CI smoke tests verifying the unprivileged `node` user can read the API entrypoint and fails safely when required runtime credentials are absent.

## Outcomes
- **TODO(user):** Add measurable production outcomes (for example, total votes recorded during the 2026 ACBF Awards, member signups, uptime, or traffic).
- Note from repository docs: the 2026 ACBF Awards catalogue included **139 nominees** across **9 countries** (`docs/awards-voting-release.md`), and the production release was recorded in commit `12842fff`.

## Links
- Live site: https://acbf.org.za (confirmed by user; also listed in `README.md` and `package.json`)
- GitHub repository: **TODO(user):** Confirm whether the GitHub repository is public and should be linked.

## Visual assets
No screenshots, architecture diagrams, or demo GIFs were found in `docs/`. The following brand/site image assets exist in `public/assets/images/`:
- `public/assets/images/about-preview.svg`
- `public/assets/images/general/DSCF7717_lr-copy.jpg`
- `public/assets/images/logos/acbf logos/acbf-logo-header.png`
- `public/assets/images/logos/acbf logos/Logo-scaled.jpg`
- **TODO(user):** Capture live UI screenshots (e.g., home page, awards voting ballot, admin dashboard) if desired for the case study.

## Article angles
1. **Running a zero-Blaze Firebase + Node.js hybrid stack**: How to keep Firebase Auth and Firestore on the free tier by moving server-side mutations, rate limiting, and transactional emails into a same-origin Node 22 Docker service behind `nginx`.
2. **Real-IP rate limiting behind Cloudflare, Traefik, and Docker**: Why `X-Forwarded-For` breaks rate limiting in containerized deployments and how to establish a clean `CF-Connecting-IP` → `nginx` → internal header trust chain.
3. **Single-process `node:sqlite` for bursty event voting**: Using Node 22's built-in SQLite with `BEGIN IMMEDIATE` transactions, derived totals, and `VACUUM INTO` backups to guarantee vote integrity without external database overhead.

## Left out, and why
- **Environment files and secrets**: Local `.env*` files exist in the repository directory and were not opened; secret values, API keys, and Firebase service account credentials are excluded for security.
- **Infrastructure network specifics**: Exact `ACBF_TRUSTED_PROXY_CIDR` ranges, server IPs, and deployment credentials are managed externally and excluded.
- **Admin/notification addresses and nominee workbooks**: Configured admin login emails, notification recipient addresses, and raw nominee spreadsheets (kept outside the repo) are excluded for privacy.

## Open questions
1. **TODO(user):** Confirm whether the GitHub repository (`acbf-org`) is public and whether its URL should be included in the case study.
2. **TODO(user):** Provide any measurable outcomes (e.g., total votes cast, member applications, or uptime) if you want them included.
3. **TODO(user):** Clarify the organisation name variation if needed: `README.md` and `AGENTS.md` list "African Community Business Federation", while your clearance specified "African Christian Business Fellowship".
4. **TODO(user):** Provide or capture screenshots of the live site, awards ballot, or admin dashboard if you want visuals in the portfolio post.
