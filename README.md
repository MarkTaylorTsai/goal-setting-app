# 目標中心 Goal Setting App

[![CI](https://github.com/MarkTaylorTsai/goal-setting-app/actions/workflows/ci.yml/badge.svg)](https://github.com/MarkTaylorTsai/goal-setting-app/actions/workflows/ci.yml)

A small full-stack app for setting goals at five time scales, planning each week around them,
and seeing how many you have achieved. The interface is in Traditional Chinese; the code and
these docs are in English.

<!-- Screenshot: add one here, e.g. ![目標中心](docs/screenshot.png) -->

## Features

- **目標中心 (`/`)** – add goals with an optional action plan, grouped as 半年 / 每季 / 每月 /
  每周 / 每日 goals. Show or hide each action plan, mark a goal achieved (and undo it), delete
  it, and choose whether achieved goals are listed.
- **每週計畫 (`/plan`)** – a Monday-to-Sunday board for any week. Add items to a day, optionally
  link each one to an open goal, tick them off, delete them, and move between weeks.
- **進度圖表 (`/chart`)** – a stacked bar chart of achieved vs. open goals for each goal type,
  plus the overall completion rate.
- Loading, error (with retry) and empty states on every page.
- REST API with validation, parameterized SQL and JSON errors.

## Tech stack

| Part      | Tools                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Front end | React 19, TypeScript (strict), Vite, React Router, Chart.js            |
| API       | Node.js 20+, Express 5 (ES modules), mysql2, Helmet                    |
| Database  | MySQL 8 (5.7+ and MariaDB 10.3+ should also work)                      |
| Tests     | Vitest + Testing Library (front end), `node --test` (API, incl. MySQL) |
| Quality   | ESLint (flat config), Prettier, GitHub Actions, Dependabot             |
| Deploy    | Docker image (API + built front end) and Docker Compose with MySQL     |

## Quick start with Docker

```sh
cp .env.example .env    # set SQL_PASSWORD and MYSQL_ROOT_PASSWORD
docker compose up --build
```

Open http://localhost:7000. Compose starts MySQL 8.4, creates the tables from `api/schema.sql`
the first time, and runs the app (the API serves the built front end).

## Local development

Requirements: Node.js 20 or newer and a MySQL database.

### 1. Database

Create a database and a user for the app, then load the schema (it is safe to run again):

```sh
mysql -u <user> -p <database> < api/schema.sql
```

### 2. API

```sh
cd api
cp .env.example .env   # then fill in the SQL_* values
npm ci
npm run dev            # restarts on changes; or: npm start
```

The API listens on http://localhost:7000 by default. Missing or invalid settings stop it with a
clear message. With a local MySQL 8 server, set `SQL_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (or use
TLS), otherwise the first login fails with a `caching_sha2_password` error.

### 3. Front end

```sh
npm ci
npm run dev
```

This serves http://localhost:3000 and proxies `/api` to the API on port 7000. To use an API
somewhere else, set `VITE_API_URL` in `.env` in the project root.

## Configuration

API (`api/.env`, see [`api/.env.example`](api/.env.example)):

| Variable                         | Default                 | Purpose                                                                                                                        |
| -------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `SQL_HOST`                       | `127.0.0.1`             | MySQL host                                                                                                                     |
| `SQL_PORT`                       | `3306`                  | MySQL port                                                                                                                     |
| `SQL_USER`                       | (required)              | MySQL user                                                                                                                     |
| `SQL_PASSWORD`                   | empty                   | MySQL password                                                                                                                 |
| `SQL_DATABASE`                   | (required)              | Database with the tables from `api/schema.sql`                                                                                 |
| `SQL_ALLOW_PUBLIC_KEY_RETRIEVAL` | `false`                 | `true` lets MySQL 8 send its RSA key for the first login without TLS; fine on localhost or a private network (Compose sets it) |
| `SQL_SSL` / `SQL_SSL_CA`         | off                     | Connect over TLS, optionally with a CA certificate file; use this for a database reached over the internet                     |
| `PORT`                           | `7000`                  | Port the API listens on                                                                                                        |
| `CORS_ORIGIN`                    | `http://localhost:3000` | Front-end origin(s) allowed to call the API, comma-separated                                                                   |
| `STATIC_DIR`                     | not set                 | Folder with the built front end to serve (Docker sets this)                                                                    |

Root `.env` (see [`.env.example`](.env.example)): `VITE_API_URL` for the front end (empty = same
origin) and the values Docker Compose uses (`SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`,
`MYSQL_ROOT_PASSWORD`, `CORS_ORIGIN`).

## Scripts

Front end (project root):

| Script              | What it does                                               |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | Vite dev server with hot reload                            |
| `npm run build`     | Typecheck and build into `dist/`                           |
| `npm run preview`   | Preview the production build                               |
| `npm test`          | Run the tests once (`npm run test:watch` to keep watching) |
| `npm run lint`      | ESLint (front end and API)                                 |
| `npm run typecheck` | TypeScript                                                 |
| `npm run format`    | Format with Prettier (`format:check` only checks)          |
| `npm run check`     | Lint, format check, typecheck and tests                    |

API (`api/`): `npm start`, `npm run dev` (restart on changes), `npm test`.

## Testing

- **Front end** (`npm test`, 21 tests): the API client, the goal reducer and date helpers, and
  the three pages rendered with Testing Library against an in-memory fake API (adding,
  completing, undoing and deleting goals; adding, ticking and deleting weekly items; moving
  between weeks; error and retry states; the chart numbers).
- **API** (`cd api && npm test`, 12 tests + 1 MySQL suite): route tests with an in-memory fake
  database that also checks every statement uses placeholders and that an injection payload
  never reaches the SQL text; config validation; serving the front end. With `RUN_DB_TESTS=1`
  and the `SQL_*` variables set, a further suite runs the API against a real MySQL database
  (UTF-8 text and emoji, dates, the foreign key that unlinks plan items when a goal is deleted,
  re-running `schema.sql`). It empties the tables in that database, so use a test database.
- **CI** runs all of the above (MySQL 8.4 as a service container) on every push and pull
  request, then builds the Docker image, starts it with Compose and calls the running app.

## API

All responses are JSON. Errors look like `{ "error": "message" }`.

| Method | Path                    | Body / query                                                                |
| ------ | ----------------------- | --------------------------------------------------------------------------- |
| GET    | `/api/health`           | – (503 when the database is down)                                           |
| GET    | `/api/goals`            | `?type=halfYearly\|quarterly\|monthly\|weekly\|daily&completed=true\|false` |
| POST   | `/api/goals`            | `{ title, actionPlan?, type }`                                              |
| PATCH  | `/api/goals/:id`        | any of `{ title, actionPlan, type, completed }`                             |
| DELETE | `/api/goals/:id`        | –                                                                           |
| GET    | `/api/weekly-plans`     | `?week=YYYY-MM-DD` (the Monday of the week)                                 |
| POST   | `/api/weekly-plans`     | `{ weekStart, dayOfWeek (0=Mon…6=Sun), content, goalId? }`                  |
| PATCH  | `/api/weekly-plans/:id` | any of `{ content, dayOfWeek, done, goalId }`                               |
| DELETE | `/api/weekly-plans/:id` | –                                                                           |

## Project structure

```
api/
  server.js             Starts the API (reads env, connects to MySQL)
  app.js                Express app and routes
  config.js             Environment variables -> validated settings
  db.js                 mysql2 pool and query helper
  schema.sql            Tables: goals, weekly_plans
  test/                 Route tests and the MySQL integration suite
src/
  main.tsx              Entry point (router)
  api.ts                Typed fetch client for the API
  types.ts              Goal and weekly plan types
  constants.ts          Goal types and day labels
  context/PageContext.tsx   Shares goal state with all pages
  hooks/useGoals.ts     Loads goals and wraps the goal API calls
  state/goalReducer.ts  Reducer for the goal list
  utils/date.ts         Week/date helpers
  components/           App, HomePage, GoalForm, GoalItem, WeeklyPlans, GoalChart, StatusMessage
  layout/               CSS modules
Dockerfile              Builds the front end and runs the API, which serves it
docker-compose.yml      MySQL 8.4 + the app
```

## Deployment

Build the Docker image (or run `npm run build` and start the API with `STATIC_DIR=../dist`) on
any host with access to a MySQL database. The API has no login, so keep it on a private network
or add authentication first.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
