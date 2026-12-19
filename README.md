# TITFitness 

TIT Fitness is an application that helps users share and learn how to create healthy dishes

# Technology
- Frontend: React 18, Vite, Tailwind CSS v4, TanStack Query
- Backend: Spring Boot 
- Database: MongoDB
- Other: Cloudinary

### Quick start with Docker

Runs MongoDB, the API and the web app with one command. Needs [Docker](https://docs.docker.com/get-docker/) only.

```bash
cp .env.example .env      # then set JWT_SECRET, e.g. openssl rand -base64 48
docker compose up --build
```

- App: http://localhost:3000 (nginx serves the React build and forwards `/api` to the backend)
- API docs: http://localhost:3000/swagger-ui.html
- Health check: http://localhost:8080/actuator/health

Load demo data into the Docker database (wipes the app collections there, then exits):

```bash
docker compose run --rm backend --spring.profiles.active=seed --app.seed.confirm-wipe=true
```

Image uploads need a real `CLOUDINARY_URL` in `.env`; everything else works without it.
`docker compose down -v` stops everything and deletes the Docker database.

### Prerequisites

Ensure you have the following installed:
- [Node.js](https://nodejs.org/) 20.19+ or 22.12+ (for the frontend)
- [Java JDK 21](https://adoptium.net/) (for the backend; Maven is bundled as `./mvnw`)
- [MongoDB](https://www.mongodb.com/) (for the database)

### Frontend

1. Clone the repository:
    ```bash
    git clone https://github.com/NguyenNhuTu09/TITFitness.git
    ```

2. Navigate to the frontend directory:
    ```bash
    cd TITFitness/frontend
    ```

3. Install the dependencies:
    ```bash
    npm install
    ```

4. Optional: if the backend is not on `http://localhost:8080`, copy `.env.example` to `.env.local` and set `VITE_API_URL`.

5. Check the code, run the tests and the production build:
    ```bash
    npm run lint
    npm test
    npm run build
    ```

### Backend

1. Navigate to the backend directory:
    ```bash
    cd TITFitness/backend
    ```

2. Create `backend/.env` from `backend/.env.example` and fill in:
    - `MONGODB_URI`, `MONGODB_DATABASE`
    - `CLOUDINARY_URL`
    - `JWT_SECRET`: at least 32 random bytes, e.g. `openssl rand -base64 48`
    - `CORS_ALLOWED_ORIGINS`: defaults to `http://localhost:5173`

3. If you are upgrading an existing database, run the migrations once (in order):
    ```bash
    mongosh "$MONGODB_URI" --file scripts/migrations/001-normalize-user-emails.js
    mongosh "$MONGODB_URI" --file scripts/migrations/002-typed-dates-and-plan-status.js
    ```

4. Build and run the tests:
    ```bash
    ./mvnw clean verify
    ```


### Running the Backend

1. Navigate to the backend directory:
    ```bash
    cd TITFitness/backend
    ```

2. Start the Spring Boot application:
    ```bash
    ./mvnw spring-boot:run
    ```

The backend will be running on:
    ```url
    http://localhost:8080
    ```

API documentation (Swagger UI) is at http://localhost:8080/swagger-ui.html.
Log in with `POST /api/v1/auth/login`, then use **Authorize** with the returned `accessToken`.

### Backend tests

```bash
cd backend
./mvnw verify
```

Unit tests need nothing else. The integration tests in `src/test/java/com/titfitness/it` start a real
MongoDB 8 in Docker with [Testcontainers](https://testcontainers.com), so Docker must be running. They call the
API over HTTP with real JWTs and cover the auth flow (register, login, refresh rotation, logout), foods and plans,
including that one user cannot change or read another user's data.

### Frontend tests

```bash
cd frontend
npm test          # Vitest + Testing Library: helpers, the create/edit forms, login
npm run e2e       # Playwright against the built app and a real backend with demo data
```

The end-to-end tests need MongoDB and the backend running with the demo data; [frontend/e2e/README.md](frontend/e2e/README.md)
has the steps. CI runs both on every pull request.

### Database indexes

The backend creates the indexes it needs at startup (`MongoIndexInitializer`), for example a unique index
on `users.email`. It compares indexes by their keys and options, not by name, so indexes left by the old
version of the app (such as `email_1`) are reused instead of failing startup with
`IndexOptionsConflict ... Index already exists with a different name`. An old index on the same field with
different options (e.g. not unique) is dropped and created again; documents are never touched.
If a unique index cannot be created because of duplicate data, startup stops with a message naming the
collection: fix the data (see `scripts/migrations`) or reset it with the demo data command below.
Indexes that the current model does not declare at all (e.g. an old unique `planName_1` on `plans`) are left
alone at startup but logged as a warning when they are unique; the demo data command below drops them.

### Demo data (wipe and reseed)

The `seed` profile is a one-off command that **deletes every document** in the app's collections
(`users`, `foods`, `exercises`, `plans`, `dayplans`, `refresh_tokens`) of the database set in
`backend/.env`, then loads fresh demo data and exits. Indexes the app declares are kept; leftover indexes from
the old app that it does not declare (such as a unique `planName_1`) are dropped, since they can reject the
demo data. It never runs on a normal start,
and it refuses to run unless you also pass `app.seed.confirm-wipe=true`.

What it creates:
- 6 accounts (1 Admin, 1 Manager, 4 Users), all with the password `Demo@12345`
  (change it with `--app.seed.demo-password=...`), e.g. `admin@titfitness.example`, `minhanh@titfitness.example`
- 24 foods and 18 exercises with likes and saves
- 2 plans per regular user (one in progress around today, one completed) with daily calorie logs

Images are links, nothing is uploaded or committed: food photos from [TheMealDB](https://www.themealdb.com),
exercise photos from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain),
avatars from [DiceBear](https://www.dicebear.com). Old images already uploaded to Cloudinary are not touched.

Before you run it, check that `MONGODB_URI` / `MONGODB_DATABASE` in `backend/.env` point at the database you
want to reset, and export a backup if you might need the old data (MongoDB Compass: open each collection,
then **Export Data**). Then, from `backend/`:

```bash
# macOS / Linux / Git Bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=seed -Dspring-boot.run.arguments=--app.seed.confirm-wipe=true
```

```powershell
# Windows PowerShell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=seed" "-Dspring-boot.run.arguments=--app.seed.confirm-wipe=true"
```

The log ends with a summary of what was deleted and inserted. Refresh the database in MongoDB Compass to see
the new documents, then start the backend normally (`./mvnw spring-boot:run`) and log in with a demo account.
Running the command again resets the data again.

### Running the Frontend

1. Navigate to the frontend directory:
    ```bash
    cd TITFitness/frontend
    ```

2. Start the React application:
    ```bash
    npm run dev
    ```

3. Open your web browser and go to:
    ```url
    http://localhost:5173
    ```

The frontend talks to `/api/v1` with a short-lived JWT access token and refreshes it automatically
with the rotating refresh token (see `frontend/src/api/client.js`).


### Frontend structure

The UI is moving page by page to a new design system built with Tailwind CSS v4:

- `src/styles/index.css`: design tokens (colors, radius, shadow, light and dark theme) as CSS variables.
  Components use the semantic names (`bg-surface`, `text-muted`, `bg-accent`), never raw colors.
- `src/ui/`: the component kit (Button, Card, Chip, Field/Input/Select, Menu, Modal, Tabs, Skeleton,
  Stat, StatusBadge, EmptyState, ErrorState, Avatar).
- `src/layout/`: the app shell (labelled sidebar, top bar and bottom tab bar on phones, and an optional
  right panel that a page fills with `<Aside>`).
- `src/api/queries.js`: TanStack Query hooks and query keys; `src/api/queryClient.js` holds the defaults.
- `src/features/`: redesigned pages (the food and exercise library so far). Older pages still use Bootstrap and SCSS until
  they are rebuilt.
