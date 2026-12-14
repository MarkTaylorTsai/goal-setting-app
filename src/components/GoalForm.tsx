import { useState, type FormEvent } from "react";
import { usePageContext } from "../context/PageContext";
import { GOAL_TYPES } from "../constants";
import type { GoalType } from "../types";
import { ErrorMessage } from "./StatusMessage";

function GoalForm() {
  const { addGoal } = usePageContext();
  const [title, setTitle] = useState("");
  const [actionPlan, setActionPlan] = useState("");
  const [type, setType] = useState<GoalType>(GOAL_TYPES[0].key);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("請輸入目標");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await addGoal({ title: title.trim(), actionPlan: actionPlan.trim(), type });
      setTitle("");
      setActionPlan("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="goal-form" onSubmit={handleSubmit}>
      <input
        value={title}
        placeholder="輸入新目標"
        aria-label="目標"
        maxLength={255}
        onChange={(e) => setTitle(e.target.value)}
        type="text"
      />
      <textarea
        value={actionPlan}
        placeholder="輸入行動計畫"
        aria-label="行動計畫"
        onChange={(e) => setActionPlan(e.target.value)}
      />
      <select
        value={type}
        aria-label="目標類型"
        onChange={(e) => setType(e.target.value as GoalType)}
      >
        {GOAL_TYPES.map((t) => (
          <option key={t.key} value={t.key}>
            {t.label}
          </option>
        ))}
      </select>
      <button type="submit" disabled={submitting}>
        {submitting ? "新增中…" : "添加目標"}
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}

export default GoalForm;
