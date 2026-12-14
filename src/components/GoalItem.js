import React, { useState } from "react";
import { usePageContext } from "../Contexts/PageContext";

// One goal in a list: shows its action plan on demand and lets the user mark
// it achieved, undo that, or delete it.
function GoalItem({ goal }) {
  const { updateGoal, deleteGoal } = usePageContext();
  const [showPlan, setShowPlan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleCompleted = () => run(() => updateGoal(goal.id, { completed: !goal.completed }));
  const remove = () => {
    if (window.confirm(`確定要刪除「${goal.title}」嗎？`)) run(() => deleteGoal(goal.id));
  };

  return (
    <li className={`goal-item${goal.completed ? " goal-item-done" : ""}`}>
      <span className="goal-title">{goal.title}</span>
      {goal.actionPlan && (
        <button type="button" onClick={() => setShowPlan((v) => !v)}>
          {showPlan ? "隱藏行動計畫" : "顯示行動計畫"}
        </button>
      )}
      <button type="button" onClick={toggleCompleted} disabled={busy}>
        {goal.completed ? "復原" : "目標達成"}
      </button>
      <button type="button" className="danger" onClick={remove} disabled={busy}>
        刪除
      </button>
      {error && <span className="inline-error">{error}</span>}
      {showPlan && goal.actionPlan && <p className="action-plan">{goal.actionPlan}</p>}
    </li>
  );
}

export default GoalItem;
