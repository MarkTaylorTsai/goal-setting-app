// Runs the API against a real MySQL database (the schema in schema.sql).
// Opt in with RUN_DB_TESTS=1 and the usual SQL_* variables; CI does this with
// a MySQL service container. The tables in that database are emptied first,
// so never point it at a database you care about.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import mysql from "mysql2/promise";
import { createApp } from "../app.js";
import { loadConfig } from "../config.js";
import { connectionOptions, createDb } from "../db.js";

const enabled = process.env.RUN_DB_TESTS === "1";

test("REST API against MySQL", { skip: !enabled && "set RUN_DB_TESTS=1 to run" }, async (t) => {
  const { db: dbConfig } = loadConfig();

  // Create the tables from schema.sql, then start from empty tables.
  const admin = await mysql.createConnection({
    ...connectionOptions(dbConfig),
    multipleStatements: true,
  });
  await admin.query(fs.readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  await admin.query(
    "SET FOREIGN_KEY_CHECKS = 0; TRUNCATE weekly_plans; TRUNCATE goals; SET FOREIGN_KEY_CHECKS = 1;",
  );
  // Running schema.sql a second time must be harmless.
  await admin.query(fs.readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  await admin.end();

  const db = createDb(dbConfig);
  const server = createApp({ db }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };

  try {
    await t.test("health", async () => {
      assert.deepEqual((await call("GET", "/health")).body, { ok: true, database: "up" });
    });

    let goal;
    await t.test("goals: create, filter, complete and undo", async () => {
      const title = "每天運動 💪 x'); DROP TABLE goals; --";
      let r = await call("POST", "/goals", { title, actionPlan: "跑步 30 分鐘", type: "daily" });
      assert.equal(r.status, 201);
      goal = r.body;
      assert.equal(goal.title, title);
      assert.equal(goal.actionPlan, "跑步 30 分鐘");
      assert.equal(goal.completed, false);
      assert.match(goal.createdAt, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

      await call("POST", "/goals", { title: "讀書", type: "monthly" });
      assert.equal((await call("GET", "/goals")).body.length, 2);
      assert.equal((await call("GET", "/goals?type=daily")).body.length, 1);

      r = await call("PATCH", `/goals/${goal.id}`, { completed: true });
      assert.equal(r.body.completed, true);
      assert.ok(r.body.completedAt);
      assert.equal((await call("GET", "/goals?completed=true")).body.length, 1);

      r = await call("PATCH", `/goals/${goal.id}`, { completed: false, title: "每天運動" });
      assert.equal(r.body.completed, false);
      assert.equal(r.body.completedAt, null);
      assert.equal(r.body.title, "每天運動");
    });

    await t.test(
      "weekly plans keep their date and lose the goal link when the goal is deleted",
      async () => {
        let r = await call("POST", "/weekly-plans", {
          weekStart: "2026-12-28",
          dayOfWeek: 6,
          content: "跨年前整理房間",
          goalId: goal.id,
        });
        assert.equal(r.status, 201);
        assert.equal(r.body.weekStart, "2026-12-28");
        const plan = r.body;

        r = await call("PATCH", `/weekly-plans/${plan.id}`, { done: true });
        assert.equal(r.body.done, true);

        r = await call("GET", "/weekly-plans?week=2026-12-28");
        assert.equal(r.body.length, 1);
        assert.equal(r.body[0].goalId, goal.id);

        assert.equal((await call("DELETE", `/goals/${goal.id}`)).status, 204);
        r = await call("GET", "/weekly-plans?week=2026-12-28");
        assert.equal(r.body[0].goalId, null);

        assert.equal((await call("DELETE", `/weekly-plans/${plan.id}`)).status, 204);
        assert.equal((await call("GET", "/weekly-plans?week=2026-12-28")).body.length, 0);
      },
    );

    await t.test("the goals table survived the injection payload", async () => {
      const r = await call("GET", "/goals");
      assert.equal(r.status, 200);
      assert.equal(r.body.length, 1);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  }
});
