# Chat Backend

NestJS + TypeScript chat backend.

- **PostgreSQL** (via Prisma): users and chats
- **Firebase Firestore**: messages and read receipts

## Prerequisites

- Node.js 20+
- Docker (for PostgreSQL)
- A Firebase project with **Firestore** enabled

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env`:

| Variable | Description |
|---|---|
| `PORT` | API port (default `3000`) |
| `POSTGRESQL_DATABASE_URL` | Postgres connection string. The default in `.env.example` matches `docker-compose.yml`. |
| `FIREBASE_PROJECT_ID` | From the service account JSON (`project_id`) |
| `FIREBASE_CLIENT_EMAIL` | From the service account JSON (`client_email`) |
| `FIREBASE_PRIVATE_KEY` | From the service account JSON (`private_key`). Keep it in double quotes with the `\n` as they are. |

**Getting the Firebase values:** Firebase Console → Project settings → **Service accounts** → **Generate new private key**. A JSON file downloads; copy the three values above from it. Never commit this file or `.env`.

### 3. Start PostgreSQL

```bash
docker compose up -d
```

### 4. Create the database tables

```bash
npm run db:migrate
npm run db:generate
```

`db:migrate` applies the migrations in `prisma/migrations` to your local database. `db:generate` creates the Prisma client used by the code.

### 5. Run the app

```bash
npm run start:dev
```

The API runs at `http://localhost:3000/api`.

## API

All routes are prefixed with `/api`.

| Method | Path | Body / Query |
|---|---|---|
| POST | `/api/user/create` | `{ name }` |
| GET | `/api/user` | all users |
| GET | `/api/user/:userId` | one user |
| GET | `/api/user/:userId/chats` | the user's chats with `memberIds` |
| POST | `/api/chat/create` | `{ userAId, userBId }`: returns the existing 1:1 chat or creates it |
| POST | `/api/chat/:chatId/message/send` | `{ senderId, text }` |
| GET | `/api/chat/:chatId/messages` | `?limit=50` (1–100): latest messages, oldest first |
| POST | `/api/chat/:chatId/message/:messageId/read` | `{ userId }` |
| POST | `/api/chat/:chatId/lastseen` | `{ userId, messageId }` (only moves forward) |
| PATCH | `/api/chat/:chatId/message/:messageId` | `{ senderId, text }` (sender only) |
| DELETE | `/api/chat/:chatId/message/:messageId` | `{ senderId }` (sender only, soft delete) |

## Project structure

One feature module. Controllers handle HTTP, services hold the business rules, and repositories are the only layer that talks to Prisma or Firestore.

```
src/
  main.ts                 global /api prefix, validation
  app.module.ts
  database/
    prisma.service.ts     Postgres connection
    firebase.provider.ts  Firestore connection
  chat/
    chat.module.ts
    controllers/          user.controller.ts, chat.controller.ts
    services/             user.service.ts, chat.service.ts, message.service.ts
    repositories/         user.repository.ts, chat.repository.ts (Postgres)
                          message.repository.ts (Firestore)
    dto/chat.dto.ts       all request DTOs
```

Firestore layout:

```
chats/{chatId}/messages/{messageId}  { senderId, text, createdAt, editedAt, deleted, readBy: { userId: time } }
chats/{chatId}/lastSeen/{userId}     { messageId, messageCreatedAt, updatedAt }
```

## Changing the database schema

Do not write migration files by hand. After editing `prisma/schema.prisma`:

```bash
npm run db:validate                          # check the schema for errors
npm run db:migrate -- --name <change_name>   # create + apply the migration
npm run db:generate                          # update the TypeScript client
```

Commit the new folder under `prisma/migrations/` along with the schema change.

**In production**, apply the committed migrations only:

```bash
npm run db:deploy
```

## Scripts

| Script | Description |
|---|---|
| `npm run start:dev` | Start in watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled app |
| `npm run format` | Format source with Prettier |
| `npm run db:validate` | Validate `schema.prisma` |
| `npm run db:format` | Format `schema.prisma` |
| `npm run db:migrate` | Create and apply migrations (development) |
| `npm run db:deploy` | Apply existing migrations (production) |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:studio` | Browse the database in a GUI |

## Stopping the database

```bash
docker compose down      # stop the container, keep data
docker compose down -v   # stop and delete all data
```
