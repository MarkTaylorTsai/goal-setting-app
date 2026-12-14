// REST API for the goal-setting app.
//
//   GET    /api/health
//   GET    /api/goals                 ?type=<goal type>&completed=true|false
//   POST   /api/goals                 { title, actionPlan?, type }
//   PATCH  /api/goals/:id             { title?, actionPlan?, type?, completed? }
//   DELETE /api/goals/:id
//   GET    /api/weekly-plans          ?week=YYYY-MM-DD (Monday of the week)
//   POST   /api/weekly-plans          { weekStart, dayOfWeek, content, goalId? }
//   PATCH  /api/weekly-plans/:id      { content?, dayOfWeek?, done?, goalId? }
//   DELETE /api/weekly-plans/:id
//
// Every query uses `?` placeholders; no SQL is ever built from request input.
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const GOAL_TYPES = ["halfYearly", "quarterly", "monthly", "weekly", "daily"];
const TITLE_MAX = 255;
const PLAN_CONTENT_MAX = 500;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Express 4 does not catch rejected promises, so wrap async handlers.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Invalid id");
  return id;
}

function requireText(value, field, max) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new HttpError(400, `${field} is required`);
  }
  const text = value.trim();
  if (text.length > max) {
    throw new HttpError(400, `${field} must be at most ${max} characters`);
  }
  return text;
}

function optionalText(value, field) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new HttpError(400, `${field} must be text`);
  return value.trim();
}

function requireGoalType(value) {
  if (!GOAL_TYPES.includes(value)) {
    throw new HttpError(400, `type must be one of: ${GOAL_TYPES.join(", ")}`);
  }
  return value;
}

function requireBoolean(value, field) {
  if (typeof value !== "boolean") throw new HttpError(400, `${field} must be true or false`);
  return value;
}

function requireDate(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, `${field} must be a date in YYYY-MM-DD format`);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${field} is not a valid date`);
  }
  return value;
}

function requireDayOfWeek(value) {
  if (!Number.isInteger(value) || value < 0 || value > 6) {
    throw new HttpError(400, "dayOfWeek must be an integer from 0 (Monday) to 6 (Sunday)");
  }
  return value;
}

function optionalGoalId(value) {
  if (value === undefined || value === null || value === "") return null;
  return parseId(value);
}

const toGoal = (row) => ({
  id: row.id,
  title: row.title,
  actionPlan: row.action_plan || "",
  type: row.type,
  completed: Boolean(row.completed),
  completedAt: row.completed_at,
  createdAt: row.created_at,
});

const toPlan = (row) => ({
  id: row.id,
  weekStart: row.week_start,
  dayOfWeek: row.day_of_week,
  content: row.content,
  done: Boolean(row.done),
  goalId: row.goal_id,
  createdAt: row.created_at,
});

function createApp({ db, corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000" }) {
  const app = express();
  app.use(cors({ origin: corsOrigin.split(",").map((o) => o.trim()) }));
  app.use(express.json({ limit: "100kb" }));

  async function findGoal(id) {
    const rows = await db.query("SELECT * FROM goals WHERE id = ?", [id]);
    if (rows.length === 0) throw new HttpError(404, "Goal not found");
    return toGoal(rows[0]);
  }

  async function findPlan(id) {
    const rows = await db.query("SELECT * FROM weekly_plans WHERE id = ?", [id]);
    if (rows.length === 0) throw new HttpError(404, "Weekly plan item not found");
    return toPlan(rows[0]);
  }

  async function ensureGoalExists(goalId) {
    if (goalId === null) return;
    const rows = await db.query("SELECT id FROM goals WHERE id = ?", [goalId]);
    if (rows.length === 0) throw new HttpError(400, "goalId does not match an existing goal");
  }

  app.get(
    "/api/health",
    asyncHandler(async (req, res) => {
      await db.query("SELECT 1");
      res.json({ ok: true });
    })
  );

  // ---- Goals ---------------------------------------------------------------

  app.get(
    "/api/goals",
    asyncHandler(async (req, res) => {
      const where = [];
      const params = [];
      if (req.query.type !== undefined) {
        where.push("type = ?");
        params.push(requireGoalType(req.query.type));
      }
      if (req.query.completed !== undefined) {
        if (!["true", "false"].includes(req.query.completed)) {
          throw new HttpError(400, "completed must be true or false");
        }
        where.push("completed = ?");
        params.push(req.query.completed === "true" ? 1 : 0);
      }
      const sql =
        "SELECT * FROM goals" +
        (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
        " ORDER BY created_at ASC, id ASC";
      const rows = await db.query(sql, params);
      res.json(rows.map(toGoal));
    })
  );

  app.post(
    "/api/goals",
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const title = requireText(body.title, "title", TITLE_MAX);
      const actionPlan = optionalText(body.actionPlan, "actionPlan");
      const type = requireGoalType(body.type);
      const result = await db.query(
        "INSERT INTO goals (title, action_plan, type) VALUES (?, ?, ?)",
        [title, actionPlan, type]
      );
      res.status(201).json(await findGoal(result.insertId));
    })
  );

  app.patch(
    "/api/goals/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id);
      const body = req.body || {};
      const sets = [];
      const params = [];
      if (body.title !== undefined) {
        sets.push("title = ?");
        params.push(requireText(body.title, "title", TITLE_MAX));
      }
      if (body.actionPlan !== undefined) {
        sets.push("action_plan = ?");
        params.push(optionalText(body.actionPlan, "actionPlan"));
      }
      if (body.type !== undefined) {
        sets.push("type = ?");
        params.push(requireGoalType(body.type));
      }
      if (body.completed !== undefined) {
        const completed = requireBoolean(body.completed, "completed");
        sets.push("completed = ?", "completed_at = ?");
        params.push(completed ? 1 : 0, completed ? new Date() : null);
      }
      if (sets.length === 0) throw new HttpError(400, "Nothing to update");

      await findGoal(id);
      await db.query(`UPDATE goals SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
      res.json(await findGoal(id));
    })
  );

  app.delete(
    "/api/goals/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id);
      const result = await db.query("DELETE FROM goals WHERE id = ?", [id]);
      if (result.affectedRows === 0) throw new HttpError(404, "Goal not found");
      res.status(204).end();
    })
  );

  // ---- Weekly plans ----------------------------------------------------------

  app.get(
    "/api/weekly-plans",
    asyncHandler(async (req, res) => {
      const week = requireDate(req.query.week, "week");
      const rows = await db.query(
        "SELECT * FROM weekly_plans WHERE week_start = ? ORDER BY day_of_week ASC, id ASC",
        [week]
      );
      res.json(rows.map(toPlan));
    })
  );

  app.post(
    "/api/weekly-plans",
    asyncHandler(async (req, res) => {
      const body = req.body || {};
      const weekStart = requireDate(body.weekStart, "weekStart");
      const dayOfWeek = requireDayOfWeek(body.dayOfWeek);
      const content = requireText(body.content, "content", PLAN_CONTENT_MAX);
      const goalId = optionalGoalId(body.goalId);
      await ensureGoalExists(goalId);
      const result = await db.query(
        "INSERT INTO weekly_plans (week_start, day_of_week, content, goal_id) VALUES (?, ?, ?, ?)",
        [weekStart, dayOfWeek, content, goalId]
      );
      res.status(201).json(await findPlan(result.insertId));
    })
  );

  app.patch(
    "/api/weekly-plans/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id);
      const body = req.body || {};
      const sets = [];
      const params = [];
      if (body.content !== undefined) {
        sets.push("content = ?");
        params.push(requireText(body.content, "content", PLAN_CONTENT_MAX));
      }
      if (body.dayOfWeek !== undefined) {
        sets.push("day_of_week = ?");
        params.push(requireDayOfWeek(body.dayOfWeek));
      }
      if (body.done !== undefined) {
        sets.push("done = ?");
        params.push(requireBoolean(body.done, "done") ? 1 : 0);
      }
      if (body.goalId !== undefined) {
        const goalId = optionalGoalId(body.goalId);
        await ensureGoalExists(goalId);
        sets.push("goal_id = ?");
        params.push(goalId);
      }
      if (sets.length === 0) throw new HttpError(400, "Nothing to update");

      await findPlan(id);
      await db.query(`UPDATE weekly_plans SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
      res.json(await findPlan(id));
    })
  );

  app.delete(
    "/api/weekly-plans/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id);
      const result = await db.query("DELETE FROM weekly_plans WHERE id = ?", [id]);
      if (result.affectedRows === 0) throw new HttpError(404, "Weekly plan item not found");
      res.status(204).end();
    })
  );

  // ---- Errors ---------------------------------------------------------------

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err.type === "entity.parse.failed") {
      res.status(400).json({ error: "Request body is not valid JSON" });
      return;
    }
    // Log the details on the server, but do not send database errors to the client.
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = { createApp, GOAL_TYPES };

if (require.main === module) {
  const { createDb } = require("./db");
  const port = Number(process.env.PORT) || 7000;
  const app = createApp({ db: createDb() });
  app.listen(port, () => {
    console.log(`Goal API listening on http://localhost:${port}`);
  });
}
