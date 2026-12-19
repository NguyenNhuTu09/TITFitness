# TITFitness

[![CI](https://github.com/NguyenNhuTu09/TITFitness/actions/workflows/ci.yml/badge.svg)](https://github.com/NguyenNhuTu09/TITFitness/actions/workflows/ci.yml)

A meal and workout planner with calorie tracking, built with **Spring Boot 4** and **React 18**.
Plan your week day by day, tick off what you ate and trained, and see calories in, out and remaining,
your streak and your weight on one dashboard. The interface is in Vietnamese.

*Ứng dụng lên kế hoạch ăn uống và tập luyện theo tuần, tự tính calo nạp, đốt và còn lại.*

**Live demo:** _add the Render link here after deploying ([docs/deploy.md](docs/deploy.md))_ ·
demo account `minhanh@titfitness.example` / `Demo@12345` (the free server sleeps when idle, so the first
visit can take about a minute)

![Dashboard](docs/screenshots/dashboard.webp)

| Weekly plan board | Food and exercise library |
|---|---|
| ![Plan board with drag and drop](docs/screenshots/plan-board.webp) | ![Library with filters and detail panel](docs/screenshots/library.webp) |
| **Create and edit form** | **Profile and weight** |
| ![Three-step form with live preview](docs/screenshots/editor.webp) | ![Profile with weight chart](docs/screenshots/profile.webp) |
| **Dark theme** | **Phone** |
| ![Dashboard in dark theme](docs/screenshots/dashboard-dark.webp) | <img src="docs/screenshots/mobile.webp" alt="Dashboard on a phone" width="260"> |

## Features

- **Weekly plan board**: plans of any length split into weeks, meals and workouts per day, drag and drop
  between days, quick add from the library, skip, notes and extra calories per day, duplicate a plan.
- **Dashboard**: calories remaining today, eaten and burned, today's timeline with one-tap ticks, a 7-day chart
  against the target, current streak and weight.
- **Calorie target**: BMR (Mifflin–St Jeor) and TDEE from age, sex, height, weight and activity, adjusted for
  the goal (lose, keep, gain), or a target you set yourself. Set during a three-step onboarding.
- **Library**: Vietnamese dishes and exercises with full-text search, filters with live counts
  (type, difficulty, calories, country), likes and saves, kept in the URL so a filtered view can be shared.
- **Create and edit**: three-step forms with image upload (Cloudinary), reorderable steps with photos and a
  live preview; only the author or an admin can edit.
- **Profile**: personal info and avatar, body profile, weight log with a 30/90/365-day chart, posted, liked
  and saved items.
- **Accounts**: JWT access tokens with rotating refresh tokens, roles (User, Manager, Admin).
- Light and dark theme, works on phones (bottom tab bar, bottom sheets), keyboard and screen reader labels.

## Tech stack

| | |
|---|---|
| Backend | Java 21, Spring Boot 4 (Web, Security, Validation, Data MongoDB, Actuator), JWT, springdoc OpenAPI, Cloudinary |
| Frontend | React 18, Vite 8, React Router 7, TanStack Query 5, Tailwind CSS 4 with its own component kit, Recharts, dnd-kit, lucide icons |
| Database | MongoDB 8 (Atlas in production), text indexes for search |
| Tests | JUnit 5 + Testcontainers (real MongoDB), Vitest + Testing Library, Playwright end-to-end |
| Delivery | GitHub Actions (backend, frontend, Docker images, end-to-end), Docker Compose, Render + Atlas |

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>React SPA] -- "REST /api/v1<br/>JWT access token" --> A[Spring Boot API]
  A -- Spring Data --> M[(MongoDB)]
  A -- image upload --> C[Cloudinary]
  subgraph Render
    S[Static site<br/>Vite build] 
    A
  end
  S -. serves .-> B
  M -.- Atlas[MongoDB Atlas]
```

- **API** (`backend/`): one package per feature (`auth`, `user`, `food`, `exercise`, `plan`, `stats`, `media`,
  `seed`) with controller, service, repository and DTO records. Errors are RFC 9457 problem details, every
  list is paged, and OpenAPI docs are at `/swagger-ui.html`.
- **Plans**: a plan has one `DayPlan` per date with embedded `PlanItem`s (meal or workout, done or skipped);
  daily calories are computed from the ticked items, so the dashboard and statistics always agree with the board.
- **Web app** (`frontend/src/`): `features/` holds one folder per screen (dashboard, plans, library, editor,
  profile, auth, onboarding), `ui/` the component kit, `layout/` the app shell, `api/` the Axios client with token
  refresh and the TanStack Query hooks (optimistic updates for ticks, moves, likes).

## Run it locally

### With Docker (everything in one command)

Needs [Docker](https://docs.docker.com/get-docker/) only.

```bash
cp .env.example .env      # then set JWT_SECRET, e.g. openssl rand -base64 48
docker compose up --build
# demo data in the Docker database (wipes it first):
docker compose run --rm backend --spring.profiles.active=seed --app.seed.confirm-wipe=true
```

- App: http://localhost:3000 (nginx serves the React build and forwards `/api` to the backend)
- API docs: http://localhost:3000/swagger-ui.html

Image uploads need a real `CLOUDINARY_URL` in `.env`; everything else works without it.
`docker compose down -v` stops everything and deletes the Docker database.

### Without Docker

Needs Node.js 20.19+ or 22.12+, JDK 21 and a MongoDB (local or Atlas).

```bash
# Backend: create backend/.env from backend/.env.example
#   MONGODB_URI, MONGODB_DATABASE, CLOUDINARY_URL, JWT_SECRET (32+ random bytes), CORS_ALLOWED_ORIGINS
cd backend
./mvnw spring-boot:run                      # http://localhost:8080

# Frontend (another terminal); set VITE_API_URL in .env.local if the API is not on :8080
cd frontend
npm install
npm run dev                                 # http://localhost:5173
```

Demo data, migrations from the old app and index handling: [docs/database.md](docs/database.md).

## Tests

```bash
cd backend && ./mvnw verify        # unit + integration tests (Testcontainers starts MongoDB, needs Docker)
cd frontend && npm test            # Vitest + Testing Library
cd frontend && npm run e2e         # Playwright, against a running backend with demo data
```

- Backend integration tests call the API over HTTP with real JWTs: the auth flow (register, login, refresh
  rotation, logout), foods and exercises with search, filters and likes, plans and their items, profile,
  statistics, and that one user cannot read or change another user's data.
- Frontend tests cover the shared helpers, the create and edit forms and login.
- End-to-end tests sign in, register and onboard, create, edit and delete a food, build a plan and tick a meal,
  and check the phone layout; any console error fails a test. Steps: [frontend/e2e/README.md](frontend/e2e/README.md).

GitHub Actions runs all of them, plus `docker compose build`, on every pull request.

## Deploy

[docs/deploy.md](docs/deploy.md) deploys the demo for free: the API as a Docker web service and the React app
as a static site on Render (both described in [`render.yaml`](render.yaml)), and the data on MongoDB Atlas.

## About

TITFitness started as a third-year university project and has since been rebuilt step by step: a layered API
with tests and CI, a new design system, and the features above.
