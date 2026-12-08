# TITFitness 

TIT Fitness is an application that helps users share and learn how to create healthy dishes

# Technology
- Frontend: Reactjs  
- Backend: Spring Boot 
- Database: MongoDB
- Other: Cloudinary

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

5. Check the code and the production build:
    ```bash
    npm run lint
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

