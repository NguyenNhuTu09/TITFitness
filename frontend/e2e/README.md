# End-to-end tests

Playwright drives the built frontend against a real backend loaded with the demo data. CI runs them in the
`e2e` job (`.github/workflows/ci.yml`); locally:

```bash
# 1. MongoDB and the backend with the demo data (never point this at a real database: the seed wipes it)
docker run -d --name e2e-mongo -p 27017:27017 mongo:8
cd backend && ./mvnw -B -DskipTests package
export MONGODB_URI=mongodb://localhost:27017 MONGODB_DATABASE=e2e CLOUDINARY_URL=cloudinary://k:s@demo \
       JWT_SECRET=$(openssl rand -base64 48) CORS_ALLOWED_ORIGINS=http://localhost:4173
java -jar target/backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=seed --app.seed.confirm-wipe=true
java -jar target/backend-0.0.1-SNAPSHOT.jar &

# 2. Build the frontend and run the tests (Playwright starts `vite preview` on :4173)
cd ../frontend
VITE_API_URL=http://localhost:8080 npm run build
npx playwright install chromium
npm run e2e
```

- `auth.setup.js` signs in as the demo user once; the other tests reuse that session.
- Image uploads are answered inside the browser (`fixtures.js`), so no Cloudinary account is needed.
- Tests create data with unique names, so they can run again without re-seeding.
- Every test fails if the page logs an error to the console.
