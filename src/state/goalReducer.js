// State for the list of goals loaded from the API.
//   status: "idle" | "loading" | "ready" | "error"

export const initialState = {
  status: "idle",
  error: null,
  items: [],
};

export function goalReducer(state, action) {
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
      console.warn(`Unknown action: ${action.type}`);
      return state;
  }
}

// Group goals by type, e.g. { halfYearly: [...], daily: [...] }.
export function groupByType(goals, types) {
  const groups = Object.fromEntries(types.map((t) => [t.key, []]));
  goals.forEach((goal) => {
    if (groups[goal.type]) groups[goal.type].push(goal);
  });
  return groups;
}
