import { useCallback, useEffect, useReducer } from "react";
import * as api from "../api";
import { goalReducer, initialState } from "../state/goalReducer";
import type { GoalChanges, NewGoal } from "../types";

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Loads goals from the API once and exposes actions that keep the local
// state in sync with the server. Actions throw on failure so the caller can
// show the error next to the control that triggered it.
export default function useGoals() {
  const [state, dispatch] = useReducer(goalReducer, initialState);

  const reload = useCallback(async () => {
    dispatch({ type: "LOAD_START" });
    try {
      dispatch({ type: "LOAD_SUCCESS", payload: await api.fetchGoals() });
    } catch (error) {
      dispatch({ type: "LOAD_FAILURE", payload: messageOf(error) });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const addGoal = useCallback(async (goal: NewGoal) => {
    const created = await api.createGoal(goal);
    dispatch({ type: "ADD_GOAL", payload: created });
    return created;
  }, []);

  const updateGoal = useCallback(async (id: number, changes: GoalChanges) => {
    const updated = await api.updateGoal(id, changes);
    dispatch({ type: "UPDATE_GOAL", payload: updated });
    return updated;
  }, []);

  const deleteGoal = useCallback(async (id: number) => {
    await api.deleteGoal(id);
    dispatch({ type: "DELETE_GOAL", payload: id });
  }, []);

  return { ...state, reload, addGoal, updateGoal, deleteGoal };
}

export type GoalsApi = ReturnType<typeof useGoals>;
