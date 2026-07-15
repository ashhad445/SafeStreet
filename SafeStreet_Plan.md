# SafeStreet — Project Plan
> AI-Powered Community Incident Reporting Platform

---

## 📦 Tech Stack

| Layer     | Technology                          | Notes                                   |
|-----------|-------------------------------------|-----------------------------------------|
| Frontend  | React 18 + TypeScript (Vite)        | React Router v6, Axios                  |
| State     | React Context + Zustand             | No Redux                                |
| Backend   | NestJS + TypeScript                 | REST + WebSocket, Modular architecture  |
| ORM       | TypeORM or Prisma                   | DB migrations required                  |
| Database  | PostgreSQL 15                       | Dockerised for local dev                |
| Auth      | JWT (Passport.js)                   | Access + refresh token pair             |
| Real-time | Socket.io via NestJS                | Rooms per role / user                   |
| AI        | Google Gemini API                   | Via NestJS proxy — no direct FE calls   |
| API Docs  | Swagger (auto-generated at `/api`)  |                                         |
| Testing   | Jest + Supertest                    | Min. 60% controller coverage            |

---

## 🚦 Development Phases

---

### Phase 1 — Foundation & Project Setup

> Goal: Get the skeleton running with auth, DB, and Docker before touching any feature.

- [x] Initialise monorepo structure (`/frontend`, `/backend`)
- [x] Set up **Vite + React 18 + TypeScript** frontend scaffold
- [x] Set up **NestJS** backend scaffold with modular folder structure
- [x] Configure **PostgreSQL 15** in Docker Compose
- [x] Write `docker-compose.yml` — single command boots DB + backend
- [x] Configure **Prisma** with full schema + `prisma generate` ✅
- [x] Store all secrets in `.env` files — no hardcoded credentials
- [x] Set up **Swagger** auto-generation at `/api` (configured in `main.ts`)
- [x] **ESLint + Prettier** pre-configured by NestJS CLI
- [x] **Jest + Supertest** pre-configured by NestJS CLI
- [x] Create a basic CI-ready `README.md`

---

### Phase 2 — Authentication & Role System

> Goal: All four roles exist, JWT works, and protected routes are enforced.

#### Backend
- [x] `AuthModule` — register, login, refresh token endpoints
- [x] JWT strategy with **Passport.js** (access + refresh token pair)
- [x] Role guard (`@Roles()` decorator) applied to all protected routes
- [x] `UsersModule` — CRUD for user accounts, role assignment
- [x] DB entities: `User` (id, name, email, passwordHash, role, department)
- [x] Supertest integration tests for all auth and role-guard endpoints

#### Frontend
- [x] Auth context / Zustand store (currentUser, tokens) with localStorage persistence
- [x] Login page — glassmorphism card, show/hide password, spinner, error alerts
- [x] Register page — role selector grid, password strength bar
- [x] Protected route wrapper — redirect unauthenticated users to `/login`
- [x] Role-based routing: CITIZEN→/citizen, WORKER→/worker, SUPERVISOR→/supervisor, ADMIN→/admin

#### Roles
| Role         | Capabilities                                                          |
|--------------|-----------------------------------------------------------------------|
| Citizen      | Submit reports, track own report status                               |
| Field Worker | View assigned incidents, update status, mark resolved                 |
| Supervisor   | Manage assignments, override routing, view SLA dashboard              |
| Admin        | Configuration, analytics, department management                       |

---

### Phase 3 — Core Data Model & Incident Reporting

> Goal: Citizens can submit incidents; data is persisted correctly.

#### Backend
- [ ] `IncidentsModule` — full CRUD
- [ ] DB entities:
  - `Incident` (id, referenceNumber, title, description, category, department, priority, status, lat, lng, citizenId, workerId, slaDeadline, createdAt, updatedAt)
  - `IncidentPhoto` (id, incidentId, url, uploadedAt)
  - `StatusUpdate` (id, incidentId, status, notes, updatedBy, timestamp)
- [ ] File upload endpoint for incident photos (multer / S3 / local)
- [ ] Auto-generate unique reference number on submission
- [ ] Proximity query helper (incidents within N metres using coordinates)
- [ ] Pagination + filtering on `GET /incidents`

#### Frontend
- [ ] **Incident Submission Form** (Citizen)
  - Title, free-text description, category dropdown
  - Location via browser Geolocation API **or** manual map pin (Leaflet)
  - Optional photo upload
  - Shows reference number after submission
- [ ] **My Reports** page — citizen's own incident list + status badges

---

### Phase 4 — Map Dashboard

> Goal: All incidents visible on an interactive map with filters.

#### Backend
- [x] Endpoint: `GET /incidents/map` returning lat/lng + metadata for all open incidents
- [x] Endpoint: `GET /incidents/heatmap` returning aggregated density data (last 30 days)

#### Frontend
- [x] Integrate **Leaflet.js** map component with color-coded pins
- [x] Colour-coded SVG pins per incident category
- [x] Click pin → incident detail side panel (no page navigation)
- [x] **Heatmap overlay** for incident density (past 30 days)
- [x] Filter toolbar: category chips, priority dropdown, heatmap toggle
- [x] Responsive layout — map tab on Citizen, full map tab on Supervisor

---

### Phase 5 — Department Routing & Assignment Workflow

> Goal: Incidents get routed to departments and assigned to workers.

#### Backend
- [x] `DepartmentsModule` — 6 departments auto-mapped: Roads, Lighting, Sanitation, Parks, Drainage, General
- [x] Assignment endpoint: `PATCH /incidents/:id/assign` (Supervisor only)
- [x] Status update endpoint: `PATCH /incidents/:id/status` (Worker + Supervisor)
- [x] `GET /incidents/assigned` for Field Worker (own assignments only)
- [x] Supervisor override for AI-assigned department/routing (`PATCH /incidents/:id/override`)

#### Frontend
- [x] **Supervisor Dashboard** — Live Map + Incident List tabs, assignment controls, AI override
- [x] **Field Worker Dashboard** — assigned incidents list with SLA countdown and Google Maps deep-link
- [x] Status update controls: `Assigned → En Route → On Site → Resolved → Closed`
- [x] Resolution notes + optional photo on close

---

### Phase 6 — AI Features (Core 3)

> Goal: AI classification, duplicate detection, and citizen message drafting are live.

#### AI Feature 1 — Incident Classifier & Router

- [x] NestJS `AIModule` / `AIProxyModule` — all LLM calls go through here, no API keys in FE
- [x] On incident submission: send title + description + coordinates to LLM
- [x] Parse response: category, department, priority, one-sentence rationale
- [x] Store classification result on the `Incident` entity
- [x] Supervisor UI shows AI rationale + override controls
- [x] **Fallback**: show category/department dropdown for manual selection if AI fails

#### AI Feature 2 — Duplicate Detector

- [x] Before creating a new incident: run proximity DB query (50 m radius, same category)
- [x] Send new description + coords + nearby incidents list to LLM
- [x] Parse response: duplicate likelihood score (0–1) + matched incident ID
- [x] Score > 0.75 → show citizen the existing incident, invite them to add supporting evidence instead of new record
- [x] **Fallback**: if AI unavailable, flag all 50 m same-category incidents for manual review

#### AI Feature 3 — Citizen Response Drafter

- [x] When worker marks incident Resolved: send resolution notes + incident type + days open to LLM
- [x] Parse response: 3–4 sentence empathetic citizen-facing message
- [x] Worker reviews draft, can edit, then sends
- [x] **Fallback**: plain text field for worker to type message manually

---

### Phase 7 — SLA Tracker & Real-Time Notifications

> Goal: SLA deadlines are enforced automatically; citizens see live updates.

#### Backend
- [ ] SLA deadline computed on incident creation:
  - Critical → 24 hours
  - High → 72 hours
  - Standard → 7 days
- [ ] NestJS **cron job** (runs every hour):
  - Flag incidents within 20% of SLA window → status `amber`
  - Flag breached incidents → status `red`
  - Trigger WebSocket notification to Supervisor room on breach
- [ ] `NotificationsModule` — Socket.io gateway
  - Rooms: per-user (citizen), per-role (supervisor), per-department
  - Events: `incident.status_changed`, `sla.warning`, `sla.breach`
- [ ] WebSocket broadcast on every status change

#### Frontend
- [ ] **Citizen status timeline** — real-time feed of status changes for their report
- [ ] WebSocket connection in citizen and supervisor dashboards
- [ ] Supervisor receives toast / alert on SLA breach
- [ ] Automated resolution message displayed to citizen when incident closes

---

### Phase 8 — Admin Dashboard & Analytics

> Goal: Admins have full visibility into system health and departmental performance.

#### Backend
- [ ] Analytics endpoints:
  - SLA compliance rate per department per month
  - Incident volume over time
  - Category breakdown
  - Average resolution time
- [ ] Department management CRUD (Admin only)
- [ ] User management — promote/demote roles

#### Frontend
- [ ] **Admin Dashboard** with at least **4 chart types** (e.g., bar, line, doughnut, heatmap)
- [ ] SLA compliance per department — colour-coded (green/amber/red)
- [ ] Incident volume trend chart
- [ ] Category breakdown chart
- [ ] Department + user management panels

---

### Phase 9 — Testing, Docs & Polish

> Goal: Minimum coverage met, Swagger complete, UI is responsive and polished.

- [ ] Supertest integration tests — all role-protected routes
- [ ] Achieve **≥ 60% controller test coverage** (Jest)
- [ ] Verify Swagger auto-generation is accurate at `/api`
- [ ] Responsive layout audit (tablet viewport)
- [ ] Error boundary + loading states on all async UI
- [ ] Docker Compose smoke test — single command brings up everything

---

### Phase 10 (Bonus) — Hotspot Predictor

> +5% bonus. AI clusters historical incidents to predict next-month high-risk zones.

- [ ] Aggregate 12 months of resolved incidents (coordinates, type, resolution date)
- [ ] Send to LLM — ask for top 5 predicted hotspot grid cells per category with confidence scores
- [ ] Store prediction results
- [ ] Display highlighted map zones on Admin dashboard
- [ ] Schedule monthly trigger (cron or manual admin action)

---

## 📋 Full Feature List

### Authentication & Users
- Multi-role JWT auth (Citizen, Field Worker, Supervisor, Admin)
- Access + refresh token pair
- Role guards on all protected API routes
- User registration, login, profile management

### Incident Reporting
- Incident submission form (title, description, category, location, photo)
- Browser Geolocation API + manual Leaflet map pin
- Unique reference number assigned at submission
- Photo upload / evidence attachment
- "Add supporting evidence" flow for duplicates

### Map Dashboard
- Interactive Leaflet.js map with colour-coded pins by category
- Incident detail panel on pin click (no page change)
- Heatmap overlay — incident density last 30 days
- Supervisor filters: department, status, priority, date range

### Department Routing & Assignment
- 6 departments: Roads, Lighting, Sanitation, Parks, Drainage, General
- AI-driven routing with supervisor override
- Supervisor assigns incidents to specific field workers
- Field worker mobile-friendly view with map navigation
- Status transitions: En Route → On Site → Resolved
- Resolution notes + photo on close

### SLA Management
- Priority tiers: Critical (24h), High (72h), Standard (7 days)
- Hourly cron — amber warning at 80% elapsed, red on breach
- WebSocket supervisor alert on SLA breach
- SLA compliance dashboard per department per month

### Real-Time Notifications (WebSocket)
- Citizen status timeline — live updates per report
- Supervisor SLA breach alerts
- Automated resolution message to citizen on close
- Socket.io rooms: per user + per role

### AI — Feature 1: Incident Classifier & Router
- Input: title + description + coordinates
- Output: category, department, priority, rationale
- Stored on incident; supervisor can override
- Fallback: manual dropdown

### AI — Feature 2: Duplicate Detector
- Input: new description + coords + nearby open incidents (50 m, same category)
- Output: duplicate likelihood score (0–1) + matched incident
- Score > 0.75 → merge flow offered to citizen
- Fallback: manual review flag

### AI — Feature 3: Citizen Response Drafter
- Input: resolution notes + incident type + days open
- Output: 3–4 sentence empathetic citizen message
- Worker edits before sending
- Fallback: manual text field

### AI — Feature 4 (Bonus): Hotspot Predictor
- Input: 12 months of resolved incidents
- Output: top 5 predicted hotspot grid cells per category + confidence scores
- Displayed as highlighted zones on admin map

### Admin & Analytics
- 4+ chart types: SLA compliance, incident volume, category breakdown, avg resolution time
- Department CRUD management
- User role management
- SLA compliance rate per department per month

### Technical / Infra
- NestJS AI proxy — no API keys exposed to frontend
- All secrets in `.env` files
- Docker Compose — single command setup
- Swagger auto-generated at `/api`
- Jest + Supertest ≥ 60% controller coverage
- Graceful AI degradation (at least one feature)
- DB migrations from scratch

---

## 📁 Deliverables Checklist

| # | Deliverable                  | Contents                                                                                         |
|---|------------------------------|--------------------------------------------------------------------------------------------------|
| 1 | System Design Document       | ER diagram, API contract, React component tree, AI architecture                                  |
| 2 | NestJS Backend               | All modules, JWT guards, WebSocket gateway, AI proxy, Swagger, Jest tests, DB migrations         |
| 3 | React Frontend               | Role-based dashboards, protected routing, AI UI components, real-time updates, 4+ charts        |
| 4 | AI Integration Report        | Prompt templates, context strategy, fallback descriptions, 2+ prompt iterations, privacy note    |
| 5 | Live Demo + Reflection Report | 15-min demo of 2 end-to-end flows, 1,500–2,000 word reflection                                  |

---

## ⚖️ Grading Weights

| Criterion                              | Weight |
|----------------------------------------|--------|
| Backend architecture & API design      | 25%    |
| React frontend — UX & state management | 20%    |
| AI integration & prompt engineering    | 25%    |
| Real-world problem coverage            | 15%    |
| System design document                 | 10%    |
| Demo & critical reflection             | 5%     |
| **Bonus: AI Feature 4 (Hotspot)**      | +5%    |

---

## ⚠️ Hard Constraints (Must Not Violate)

- No API keys in any frontend code — all LLM calls go through NestJS proxy
- No hardcoded secrets — `.env` only
- At least one AI feature must gracefully degrade when AI service is unavailable
- All role-protected routes must have Supertest integration tests
- Swagger must be auto-generated (not hand-written)
- Docker Compose must bring up DB + backend with one command
- All AI-generated code must be reviewed, understood, and documented by the team
- Reflection report and system design document must be written by the team (no AI generation)
