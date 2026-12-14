import { expect, test } from "vitest";
import { goalReducer, groupByType, initialState } from "./goalReducer";
import { GOAL_TYPES } from "../constants";
import type { Goal, GoalType } from "../types";

const goal = (id: number, type: GoalType = "daily", extra: Partial<Goal> = {}): Goal => ({
  id,
  title: `g${id}`,
  actionPlan: "",
  type,
  completed: false,
  completedAt: null,
  createdAt: "2026-01-01 00:00:00",
  ...extra,
});

test("load lifecycle", () => {
  let state = goalReducer(initialState, { type: "LOAD_START" });
  expect(state.status).toBe("loading");
  state = goalReducer(state, { type: "LOAD_SUCCESS", payload: [goal(1)] });
  expect(state).toMatchObject({ status: "ready", error: null, items: [goal(1)] });
  state = goalReducer(state, { type: "LOAD_FAILURE", payload: "boom" });
  expect(state).toMatchObject({ status: "error", error: "boom" });
});

test("add, update and delete", () => {
  let state = { ...initialState, items: [goal(1)] };
  state = goalReducer(state, { type: "ADD_GOAL", payload: goal(2) });
  expect(state.items.map((g) => g.id)).toEqual([1, 2]);
  state = goalReducer(state, {
    type: "UPDATE_GOAL",
    payload: goal(1, "daily", { completed: true }),
  });
  expect(state.items[0].completed).toBe(true);
  state = goalReducer(state, { type: "DELETE_GOAL", payload: 1 });
  expect(state.items.map((g) => g.id)).toEqual([2]);
});

test("groupByType puts each goal under its type", () => {
  const groups = groupByType([goal(1, "daily"), goal(2, "monthly"), goal(3, "daily")], GOAL_TYPES);
  expect(groups.daily.map((g) => g.id)).toEqual([1, 3]);
  expect(groups.monthly.map((g) => g.id)).toEqual([2]);
  expect(groups.halfYearly).toEqual([]);
});
