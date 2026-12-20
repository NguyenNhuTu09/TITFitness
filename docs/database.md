# Database

MongoDB holds `users`, `foods`, `exercises`, `plans`, `dayplans`, `body_logs`, `refresh_tokens` and, for the
social features, `follows`, `activities`, `notifications` and `blocks`.

## Social data

| Collection | Fields | Indexes |
| --- | --- | --- |
| `follows` | `followerId`, `followeeId`, `status` (`ACTIVE` / `PENDING`), `createdAt` | unique `{followerId, followeeId}`; `{followeeId, status, createdAt: -1, _id: -1}`; `{followerId, status, createdAt: -1, _id: -1}` |
| `foods`, `exercises` (added) | `visibility` (`PUBLIC` / `FOLLOWERS` / `PRIVATE`; missing = `PUBLIC`) | `{userID, visibility, createdAt: -1}` |
| `plans` (added) | `visibility` (missing = `PRIVATE`), `copyCount`, `copiedFrom` (`planId`, `ownerId`) | `{userId, visibility, createdAt: -1}`; `{visibility, copyCount: -1}` |
| `activities` | `actorId`, `type` (`FOOD` / `EXERCISE` / `PLAN`), `refId`, `visibility`, `createdAt` | `{actorId, createdAt: -1, _id: -1}`; unique `{type, refId}` |
| `notifications` | `recipientId`, `type`, `actorId`, `target` (`type`, `id`, `title`, `image`), `read`, `createdAt` | `{recipientId, createdAt: -1, _id: -1}`; `{recipientId, read}`; TTL 90 days on `createdAt` |
| `blocks` | `blockerId`, `blockedId`, `createdAt` | unique `{blockerId, blockedId}`; `{blockedId}`; `{blockerId, createdAt: -1, _id: -1}` |
| `users` (added fields) | `bio`, `privacy` (`privateAccount`, `defaultVisibility.{food,exercise,plan}`, `showFollowLists`, `showBody`), `stats` (`followers`, `following`, `likesReceived`) | unchanged |

Follows are a collection of their own, not an array in the user document, because a user can have any number of
followers. Following is an insert guarded by the unique index, so the same follow sent twice at once is stored
once; `stats` only move (atomic `$inc`) when an insert or delete really happened, and a like only counts when the
`likes` array really changed. A nightly job (`StatsReconciler`, 03:30 Vietnam time, also run after loading demo data)
recomputes every counter from `follows` and the `likes` arrays, in case one ever drifts. It needs no transaction,
so it works on a standalone MongoDB.

Who may see an item is decided in one place, `VisibilityPolicy`: the author sees everything, `PUBLIC` is for
everyone, `FOLLOWERS` for the author's followers (on the author's profile and in their feed, never in the library),
`PRIVATE` for the author only; a private account shows nothing on its profile to non-followers. Items without a
`visibility` keep their old behaviour (foods and exercises public, plans private), so no migration is needed.

The feed is built when it is read (fan-out on read): `activities` has one entry per shared item (none for
`PRIVATE` ones; a plan is posted when it is first shared), kept in step whenever an item is created, changed or
deleted. `GET /feed` takes the activities of the followed accounts, newest first by cursor, then loads the items with
one query per type. Nothing is written per follower when someone posts, which fits a few hundred follows per user
and makes unfollow instant; past thousands of follows per user, switch to fan-out on write (an inbox entry per
follower). Content from before the feed existed has no activity: the demo data command rebuilds them
(`ActivityService.rebuild`).

Notifications are written by a background listener on events (follow, follow request / accepted, like, plan
copied), so the request that caused them does not wait. The same actor doing the same thing to the same target
within an hour makes no second notification, nobody is notified about their own actions, and MongoDB deletes
notifications 90 days after they were made (TTL index). Once stored, a notification is also pushed to the
recipient's open WebSockets (STOMP at `/ws`, queue `/user/queue/notifications`, access token in the CONNECT frame);
REST stays the source of truth. The broker is in memory, which is enough for one backend instance; with several
instances, switch `WebSocketConfig` to a STOMP broker relay (e.g. RabbitMQ) so every instance reaches every socket. Blocking removes follows in both directions; a user who
blocked someone is shown to them as not found, and blocked accounts are left out of lists, the library and
suggestions.

Users created before these fields existed have no `privacy` or `stats`: the backend reads them as the defaults
(public account, foods and exercises `PUBLIC`, plans `PRIVATE`, follow lists shown, body hidden) and zero counters,
so no migration is needed.

Lists of follows are paged by cursor (`?cursor=&size=`), newest first: the cursor holds `createdAt` and `_id` of the
last item, so pages stay stable while new follows arrive.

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
(`users`, `foods`, `exercises`, `plans`, `dayplans`, `body_logs`, `refresh_tokens`, `follows`, `activities`, `notifications`, `blocks`) of the database set in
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
- follows (every account follows the next three), shared plans (finished ones public, current ones for
  followers) and the feed entries for all of it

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
