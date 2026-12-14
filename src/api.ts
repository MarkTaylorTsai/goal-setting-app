import type {
  Goal,
  GoalChanges,
  NewGoal,
  NewWeeklyPlan,
  WeeklyPlan,
  WeeklyPlanChanges,
} from "./types";

// Base URL of the Express API (see api/). Empty means the same origin: the Vite
// dev server proxies /api to the API, and in production the API serves the app.
// Set VITE_API_URL (e.g. http://localhost:7000) when the API runs elsewhere.
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const TIMEOUT_MS = 10_000;

/** An error whose message can be shown to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined>;

export async function request<T>(
  method: string,
  path: string,
  { body, query }: { body?: unknown; query?: Query } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const url = `${API_URL}/api${path}${params.size ? `?${params}` : ""}`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("無法連線到伺服器，請確認 API 已啟動");
  }

  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = (data as { error?: string } | null)?.error;
    throw new ApiError(
      message || `發生錯誤（HTTP ${response.status}），請稍後再試`,
      response.status,
    );
  }
  return data as T;
}

// Goals
export const fetchGoals = () => request<Goal[]>("GET", "/goals");
export const createGoal = (goal: NewGoal) => request<Goal>("POST", "/goals", { body: goal });
export const updateGoal = (id: number, changes: GoalChanges) =>
  request<Goal>("PATCH", `/goals/${id}`, { body: changes });
export const deleteGoal = (id: number) => request<void>("DELETE", `/goals/${id}`);

// Weekly plans
export const fetchWeeklyPlans = (weekStart: string) =>
  request<WeeklyPlan[]>("GET", "/weekly-plans", { query: { week: weekStart } });
export const createWeeklyPlan = (plan: NewWeeklyPlan) =>
  request<WeeklyPlan>("POST", "/weekly-plans", { body: plan });
export const updateWeeklyPlan = (id: number, changes: WeeklyPlanChanges) =>
  request<WeeklyPlan>("PATCH", `/weekly-plans/${id}`, { body: changes });
export const deleteWeeklyPlan = (id: number) => request<void>("DELETE", `/weekly-plans/${id}`);
