// Route tests that run without MySQL: an in-memory fake stands in for the
// database and checks that every statement uses placeholders for its values.
// Run with: npm test (Node 20+).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.js";
import { ConfigError, loadConfig } from "../config.js";

function createFakeDb() {
  const tables = { goals: [], weekly_plans: [] };
  const nextId = { goals: 1, weekly_plans: 1 };
  const statements = [];

  async function query(sql, params = []) {
    statements.push({ sql, params });
    const placeholders = (sql.match(/\?/g) || []).length;
    assert.equal(placeholders, params.length, `placeholder count mismatch in: ${sql}`);

    if (sql === "SELECT 1") return [{ 1: 1 }];
    let m;
    if ((m = sql.match(/^INSERT INTO (\w+) \(([^)]+)\) VALUES/))) {
      const [, table, cols] = m;
      const row = { id: nextId[table]++, created_at: "2026-01-01 00:00:00" };
      if (table === "goals") Object.assign(row, { completed: 0, completed_at: null });
      if (table === "weekly_plans") row.done = 0;
      cols
        .split(",")
        .map((c) => c.trim())
        .forEach((c, i) => (row[c] = params[i]));
      tables[table].push(row);
      return { insertId: row.id, affectedRows: 1 };
    }
    if ((m = sql.match(/^SELECT (?:\*|id) FROM (\w+) WHERE id = \?$/))) {
      return tables[m[1]].filter((r) => r.id === params[0]).map((r) => ({ ...r }));
    }
    if ((m = sql.match(/^SELECT \* FROM (\w+)(?: WHERE (.+?))? ORDER BY/))) {
      const [, table, where] = m;
      const conds = where ? where.split(" AND ").map((c) => c.replace(" = ?", "")) : [];
      return tables[table]
        .filter((r) => conds.every((c, i) => r[c] === params[i]))
        .map((r) => ({ ...r }));
    }
    if ((m = sql.match(/^UPDATE (\w+) SET (.+) WHERE id = \?$/))) {
      const [, table, sets] = m;
      const row = tables[table].find((r) => r.id === params[params.length - 1]);
      sets.split(", ").forEach((s, i) => (row[s.replace(" = ?", "")] = params[i]));
      return { affectedRows: row ? 1 : 0 };
    }
    if ((m = sql.match(/^DELETE FROM (\w+) WHERE id = \?$/))) {
      const before = tables[m[1]].length;
      tables[m[1]] = tables[m[1]].filter((r) => r.id !== params[0]);
      return { affectedRows: before - tables[m[1]].length };
    }
    throw new Error(`Fake DB does not understand: ${sql}`);
  }

  return { query, statements, tables };
}

async function withServer(fn, { db = createFakeDb(), staticDir = null } = {}) {
  const app = createApp({ db, corsOrigin: "http://localhost:3000", staticDir });
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const isJson = (res.headers.get("content-type") || "").includes("application/json");
    return { status: res.status, body: text && isJson ? JSON.parse(text) : text || null };
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await fn(call, db);
  } finally {
    console.error = originalError;
    server.close();
  }
}

test("health check", () =>
  withServer(async (call) => {
    assert.deepEqual(await call("GET", "/api/health"), {
      status: 200,
      body: { ok: true, database: "up" },
    });
  }));

test("health check reports a database that is down", () =>
  withServer(
    async (call) => {
      assert.deepEqual(await call("GET", "/api/health"), {
        status: 503,
        body: { ok: false, database: "down" },
      });
    },
    { db: { query: async () => Promise.reject(new Error("ECONNREFUSED")) } },
  ));

test("goal CRUD", () =>
  withServer(async (call) => {
    let r = await call("POST", "/api/goals", {
      title: " Run 10k ",
      actionPlan: "3x a week",
      type: "monthly",
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.title, "Run 10k");
    assert.equal(r.body.completed, false);
    const id = r.body.id;

    r = await call("GET", "/api/goals?type=monthly");
    assert.equal(r.body.length, 1);

    r = await call("PATCH", `/api/goals/${id}`, { completed: true });
    assert.equal(r.status, 200);
    assert.equal(r.body.completed, true);

    r = await call("GET", "/api/goals?completed=false");
    assert.equal(r.body.length, 0);

    r = await call("DELETE", `/api/goals/${id}`);
    assert.equal(r.status, 204);
    r = await call("DELETE", `/api/goals/${id}`);
    assert.equal(r.status, 404);
  }));

test("goal validation", () =>
  withServer(async (call) => {
    assert.equal((await call("POST", "/api/goals", { title: "", type: "daily" })).status, 400);
    assert.equal((await call("POST", "/api/goals", { title: "x", type: "yearly" })).status, 400);
    assert.equal((await call("PATCH", "/api/goals/abc", { title: "x" })).status, 400);
    assert.equal((await call("PATCH", "/api/goals/99", { title: "x" })).status, 404);
    assert.equal((await call("PATCH", "/api/goals/1", {})).status, 400);
    assert.equal((await call("GET", "/api/goals?type=nope")).status, 400);
    assert.equal((await call("GET", "/api/nope")).status, 404);
  }));

test("weekly plan CRUD", () =>
  withServer(async (call) => {
    const goal = (await call("POST", "/api/goals", { title: "Read", type: "weekly" })).body;
    let r = await call("POST", "/api/weekly-plans", {
      weekStart: "2026-12-14",
      dayOfWeek: 2,
      content: "Read 30 pages",
      goalId: goal.id,
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.goalId, goal.id);
    const id = r.body.id;

    r = await call("GET", "/api/weekly-plans?week=2026-12-14");
    assert.equal(r.body.length, 1);
    r = await call("GET", "/api/weekly-plans?week=2026-12-21");
    assert.equal(r.body.length, 0);

    r = await call("PATCH", `/api/weekly-plans/${id}`, { done: true, dayOfWeek: 3 });
    assert.equal(r.body.done, true);
    assert.equal(r.body.dayOfWeek, 3);

    assert.equal((await call("DELETE", `/api/weekly-plans/${id}`)).status, 204);
  }));

test("weekly plan validation", () =>
  withServer(async (call) => {
    assert.equal((await call("GET", "/api/weekly-plans")).status, 400);
    assert.equal((await call("GET", "/api/weekly-plans?week=2026-02-30")).status, 400);
    const base = { weekStart: "2026-12-14", dayOfWeek: 0, content: "x" };
    assert.equal((await call("POST", "/api/weekly-plans", { ...base, dayOfWeek: 7 })).status, 400);
    assert.equal((await call("POST", "/api/weekly-plans", { ...base, goalId: 42 })).status, 400);
  }));

test("user input never ends up inside SQL text", () =>
  withServer(async (call, db) => {
    const payload = "x'); DROP TABLE goals; --";
    const r = await call("POST", "/api/goals", { title: payload, type: "daily" });
    assert.equal(r.status, 201);
    assert.equal(r.body.title, payload);
    for (const { sql } of db.statements) assert.ok(!sql.includes("DROP TABLE"), sql);
  }));

test("invalid JSON body gets a 400", () =>
  withServer(async () => {
    const app = createApp({ db: createFakeDb() });
    const server = app.listen(0);
    await new Promise((r) => server.once("listening", r));
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/goals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not json",
    });
    server.close();
    assert.equal(res.status, 400);
  }));

test("database errors are not sent to the client", () =>
  withServer(
    async (call) => {
      const r = await call("GET", "/api/goals");
      assert.equal(r.status, 500);
      assert.deepEqual(r.body, { error: "Internal server error" });
    },
    { db: { query: async () => Promise.reject(new Error("ER_ACCESS_DENIED: secret detail")) } },
  ));

test("oversized bodies get a 413", () =>
  withServer(async (call) => {
    const r = await call("POST", "/api/goals", { title: "x".repeat(200_000), type: "daily" });
    assert.equal(r.status, 413);
  }));

test("serves the built front end with a fallback for client-side routes", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "goal-app-"));
  fs.writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>目標中心</title>");
  fs.writeFileSync(path.join(dir, "app.js"), "console.log(1)");
  try {
    await withServer(
      async (call) => {
        for (const page of ["/", "/plan", "/chart"]) {
          const r = await call("GET", page);
          assert.equal(r.status, 200);
          assert.match(r.body, /目標中心/);
        }
        assert.equal((await call("GET", "/app.js")).body, "console.log(1)");
        assert.equal((await call("GET", "/api/nope")).status, 404);
      },
      { staticDir: path.relative(process.cwd(), dir) },
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("loadConfig validates the environment", () => {
  assert.throws(() => loadConfig({}), ConfigError);
  assert.throws(() => loadConfig({ SQL_USER: "u", SQL_DATABASE: "d", PORT: "x" }), ConfigError);
  const config = loadConfig({
    SQL_USER: "u",
    SQL_DATABASE: "goals",
    CORS_ORIGIN: "http://a.test, http://b.test",
  });
  assert.equal(config.port, 7000);
  assert.deepEqual(config.corsOrigin, ["http://a.test", "http://b.test"]);
  assert.deepEqual(config.db, {
    host: "127.0.0.1",
    port: 3306,
    user: "u",
    password: "",
    database: "goals",
    ssl: false,
    sslCa: null,
    allowPublicKeyRetrieval: false,
  });
  const tls = loadConfig({ SQL_USER: "u", SQL_DATABASE: "d", SQL_SSL: "true" }).db;
  assert.equal(tls.ssl, true);
  assert.throws(
    () => loadConfig({ SQL_USER: "u", SQL_DATABASE: "d", SQL_ALLOW_PUBLIC_KEY_RETRIEVAL: "maybe" }),
    ConfigError,
  );
});
