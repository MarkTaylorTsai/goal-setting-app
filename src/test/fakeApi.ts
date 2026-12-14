import { vi } from "vitest";
import type { Goal, WeeklyPlan } from "../types";

// A tiny in-memory stand-in for the REST API, installed as globalThis.fetch.
export function installFakeApi({ goals = [] as Goal[], plans = [] as WeeklyPlan[] } = {}) {
  const state = { goals: [...goals], plans: [...plans] };
  let nextId = 100;

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const [, , resource, rawId] = url.pathname.split("/");
    const id = Number(rawId);

    if (resource === "goals") {
      if (method === "GET") return json(state.goals);
      if (method === "POST") {
        const goal: Goal = {
          id: nextId++,
          title: body.title,
          actionPlan: body.actionPlan ?? "",
          type: body.type,
          completed: false,
          completedAt: null,
          createdAt: "2026-12-14 10:00:00",
        };
        state.goals.push(goal);
        return json(goal, 201);
      }
      const goal = state.goals.find((g) => g.id === id);
      if (!goal) return json({ error: "Goal not found" }, 404);
      if (method === "PATCH") {
        Object.assign(goal, body);
        return json(goal);
      }
      if (method === "DELETE") {
        state.goals = state.goals.filter((g) => g.id !== id);
        return new Response(null, { status: 204 });
      }
    }

    if (resource === "weekly-plans") {
      if (method === "GET") {
        return json(state.plans.filter((p) => p.weekStart === url.searchParams.get("week")));
      }
      if (method === "POST") {
        const plan: WeeklyPlan = {
          id: nextId++,
          weekStart: body.weekStart,
          dayOfWeek: body.dayOfWeek,
          content: body.content,
          goalId: body.goalId ?? null,
          done: false,
          createdAt: "2026-12-14 10:00:00",
        };
        state.plans.push(plan);
        return json(plan, 201);
      }
      const plan = state.plans.find((p) => p.id === id);
      if (!plan) return json({ error: "Weekly plan item not found" }, 404);
      if (method === "PATCH") {
        Object.assign(plan, body);
        return json(plan);
      }
      if (method === "DELETE") {
        state.plans = state.plans.filter((p) => p.id !== id);
        return new Response(null, { status: 204 });
      }
    }
    return json({ error: "Not found" }, 404);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { state, fetchMock };
}

export const makeGoal = (id: number, extra: Partial<Goal> = {}): Goal => ({
  id,
  title: `Goal ${id}`,
  actionPlan: "",
  type: "daily",
  completed: false,
  completedAt: null,
  createdAt: "2026-12-01 09:00:00",
  ...extra,
});
