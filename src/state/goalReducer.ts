import type { Goal, GoalType } from "../types";

// State for the list of goals loaded from the API.
export interface GoalState {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  items: Goal[];
}

export type GoalAction =
  | { type: "LOAD_START" }
  | { type: "LOAD_SUCCESS"; payload: Goal[] }
  | { type: "LOAD_FAILURE"; payload: string }
  | { type: "ADD_GOAL"; payload: Goal }
  | { type: "UPDATE_GOAL"; payload: Goal }
  | { type: "DELETE_GOAL"; payload: number };

export const initialState: GoalState = {
  status: "idle",
  error: null,
  items: [],
};

export function goalReducer(state: GoalState, action: GoalAction): GoalState {
  switch (action.type) {
    case "LOAD_START":
      return { ...state, status: "loading", error: null };
    case "LOAD_SUCCESS":
      return { ...state, status: "ready", error: null, items: action.payload };
    case "LOAD_FAILURE":
      return { ...state, status: "error", error: action.payload };
    case "ADD_GOAL":
      return { ...state, items: [...state.items, action.payload] };
    case "UPDATE_GOAL":
      return {
        ...state,
        items: state.items.map((goal) => (goal.id === action.payload.id ? action.payload : goal)),
      };
    case "DELETE_GOAL":
      return { ...state, items: state.items.filter((goal) => goal.id !== action.payload) };
    default:
      return state;
  }
}

// Group goals by type, e.g. { halfYearly: [...], daily: [...] }.
export function groupByType(goals: Goal[], types: { key: GoalType }[]): Record<GoalType, Goal[]> {
  const groups = Object.fromEntries(types.map((t) => [t.key, [] as Goal[]])) as Record<
    GoalType,
    Goal[]
  >;
  for (const goal of goals) groups[goal.type]?.push(goal);
  return groups;
}
