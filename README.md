# 目標中心 Goal Setting App

A small full-stack app for setting goals at five time scales, planning each
week around them, and seeing how many you have achieved.

- **Front end:** React 18 (Create React App), React Router 6, Chart.js
- **Back end:** Express 4 REST API (`api/`) on MySQL

## Features

- **目標中心 (`/`)** – add goals with an optional action plan, grouped as
  半年 / 每季 / 每月 / 每周 / 每日 goals. Show or hide each action plan, mark a
  goal achieved (and undo it), delete it, and choose whether achieved goals
  are listed.
- **每週計畫 (`/plan`)** – a Monday-to-Sunday board for any week. Add items to a
  day, optionally link each one to an open goal, tick them off, delete them,
  and move between weeks.
- **進度圖表 (`/chart`)** – a stacked bar chart of achieved vs. open goals for
  each goal type, plus the overall completion rate.
- Loading, error (with retry) and empty states on every page.

## Requirements

- Node.js 18 or newer
- MySQL 5.7+/8.x or MariaDB 10.3+

## Setup

### 1. Database

Create a database and a user for the app, then load the schema:

```sh
mysql -u <user> -p <database> < api/schema.sql
```

The API uses the `mysql` npm package, which does not support MySQL 8's default
`caching_sha2_password` authentication. On MySQL 8, create the app's user
with `IDENTIFIED WITH mysql_native_password BY '...'`, or switch the API to the
`mysql2` package (its `createPool`/`query` API is compatible).

### 2. API

```sh
cd api
cp .env.example .env   # then fill in the SQL_* values
npm install
npm run dev            # or: npm start
```

The API listens on `http://localhost:7000` by default (`PORT` in `api/.env`).
`CORS_ORIGIN` sets which front-end origin may call it (default
`http://localhost:3000`; separate several with commas).

### 3. Front end

```sh
npm install
npm start
```

This opens `http://localhost:3000`. If the API is not at
`http://127.0.0.1:7000`, create `.env.local` in the project root with
`REACT_APP_API_URL=http://your-api-host:port`.

## Tests

```sh
cd api && npm test   # API route tests, use an in-memory fake database
npm test             # front-end reducer and date helper tests
```

## API

All responses are JSON. Errors look like `{ "error": "message" }`.

| Method | Path | Body / query |
| --- | --- | --- |
| GET | `/api/health` | – |
| GET | `/api/goals` | `?type=halfYearly\|quarterly\|monthly\|weekly\|daily&completed=true\|false` |
| POST | `/api/goals` | `{ title, actionPlan?, type }` |
| PATCH | `/api/goals/:id` | any of `{ title, actionPlan, type, completed }` |
| DELETE | `/api/goals/:id` | – |
| GET | `/api/weekly-plans` | `?week=YYYY-MM-DD` (the Monday of the week) |
| POST | `/api/weekly-plans` | `{ weekStart, dayOfWeek (0=Mon…6=Sun), content, goalId? }` |
| PATCH | `/api/weekly-plans/:id` | any of `{ content, dayOfWeek, done, goalId }` |
| DELETE | `/api/weekly-plans/:id` | – |

## Project structure

```
api/
  app.js              Express app and routes (run with node app.js)
  db.js               MySQL pool and promise-based query helper
  schema.sql          Tables: goals, weekly_plans
  test/app.test.js    Route tests (node:test)
  .env.example        Environment variable names
src/
  api.js              Axios client for the API
  constants.js        Goal types and day labels
  Contexts/PageContext.js  Shares goal state with all pages
  hooks/useGoals.js   Loads goals and wraps the goal API calls
  state/goalReducer.js     Reducer for the goal list
  utils/date.js       Week/date helpers
  components/         App, HomePage, GoalForm, GoalItem, WeeklyPlans,
                      GoalChart, StatusMessage
  layout/             CSS modules
```
