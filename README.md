# SafeStreet

> AI-Powered Community Incident Reporting Platform — Web Technologies Course Project

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | React 18 + TypeScript (Vite)      |
| State     | React Context + Zustand           |
| Backend   | NestJS + TypeScript               |
| ORM       | Prisma                            |
| Database  | PostgreSQL 15                     |
| Auth      | JWT (Passport.js)                 |
| Real-time | Socket.io via NestJS              |
| AI        | Google Gemini API                 |
| API Docs  | Swagger (`/api`)                  |
| Testing   | Jest + Supertest                  |

---

## Project Structure

```
SafeStreet/
├── frontend/          # Vite + React 18 + TypeScript
├── backend/           # NestJS + TypeScript
├── docker-compose.yml # Starts DB + backend with one command
├── .env.example       # Copy to .env and fill in secrets
└── SafeStreet_Plan.md # Full project plan with phases
```

---

## Prerequisites

| Tool         | Version  | Download                          |
|--------------|----------|-----------------------------------|
| Node.js      | ≥ 18     | https://nodejs.org                |
| npm          | ≥ 9      | bundled with Node                 |
| Docker Desktop | latest | https://www.docker.com/products/docker-desktop |
| Git          | latest   | https://git-scm.com               |

---

## Quick Start

### 1. Clone and configure environment

```bash
git clone <repo-url>
cd SafeStreet

# Copy the env template and fill in your values
cp .env.example backend/.env
```

Edit `backend/.env` and set:
- `DB_PASSWORD` — choose a strong password
- `JWT_SECRET` and `JWT_REFRESH_SECRET` — generate with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- `GEMINI_API_KEY` — get yours at https://aistudio.google.com/app/apikey

### 2. Start the database (Docker)

```bash
docker compose up db -d
```

### 3. Run the backend

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run start:dev
```

Swagger docs available at: **http://localhost:3000/api**

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend available at: **http://localhost:5173**

### 5. (Optional) Start everything with Docker

```bash
docker compose up --build
```

---

## Running Tests

```bash
cd backend
npm run test         # unit tests
npm run test:e2e     # integration tests
npm run test:cov     # coverage report (target ≥ 60%)
```

---

## Environment Variables

See [`.env.example`](.env.example) for all required variables. **Never commit `.env` files.**

---

## Git Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(auth): add refresh token rotation
fix(incidents): correct SLA deadline calculation
chore(deps): update Prisma to v6
```

---

## Team

- Team of 3–5 students
- Individual contribution tracked via Git commit history
- Individual viva (5 min) on Demo Day
