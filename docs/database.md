# Database

MongoDB holds `users`, `foods`, `exercises`, `plans`, `dayplans`, `body_logs` and `refresh_tokens`.

## Upgrading a database from the old app

Run the migrations once, in order, before starting the new backend on it:

```bash
mongosh "$MONGODB_URI" --file backend/scripts/migrations/001-normalize-user-emails.js
mongosh "$MONGODB_URI" --file backend/scripts/migrations/002-typed-dates-and-plan-status.js
```

## Database indexes

The backend creates the indexes it needs at startup (`MongoIndexInitializer`), for example a unique index
on `users.email`. It compares indexes by their keys and options, not by name, so indexes left by the old
version of the app (such as `email_1`) are reused instead of failing startup with
`IndexOptionsConflict ... Index already exists with a different name`. An old index on the same field with
different options (e.g. not unique) is dropped and created again; documents are never touched.
If a unique index cannot be created because of duplicate data, startup stops with a message naming the
collection: fix the data (see `scripts/migrations`) or reset it with the demo data command below.
Indexes that the current model does not declare at all (e.g. an old unique `planName_1` on `plans`) are left
alone at startup but logged as a warning when they are unique; the demo data command below drops them.

## Demo data (wipe and reseed)

The `seed` profile is a one-off command that **deletes every document** in the app's collections
(`users`, `foods`, `exercises`, `plans`, `dayplans`, `body_logs`, `refresh_tokens`) of the database set in
`backend/.env`, then loads fresh demo data and exits. Indexes the app declares are kept; leftover indexes from
the old app that it does not declare (such as a unique `planName_1`) are dropped, since they can reject the
demo data. It never runs on a normal start,
and it refuses to run unless you also pass `app.seed.confirm-wipe=true`.

What it creates:
- 6 accounts (1 Admin, 1 Manager, 4 Users), all with the password `Demo@12345`
  (change it with `--app.seed.demo-password=...`), e.g. `admin@titfitness.example`, `minhanh@titfitness.example`
- 24 foods and 18 exercises with likes and saves
- 2 plans per regular user (one in progress around today, one completed) with ticked meals and workouts
- about 3 months of weight entries per regular user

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
