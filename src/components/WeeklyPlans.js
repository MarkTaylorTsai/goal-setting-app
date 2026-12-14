import React, { useCallback, useEffect, useState } from "react";
import * as api from "../api";
import { usePageContext } from "../Contexts/PageContext";
import { DAY_LABELS, GOAL_TYPE_LABELS } from "../constants";
import { addDays, formatMonthDay, startOfWeek } from "../utils/date";
import { ErrorMessage, Loading } from "./StatusMessage";

// Form to add one item to a day. Items can optionally be linked to a goal.
function AddPlanForm({ onAdd, goals }) {
  const [content, setContent] = useState("");
  const [goalId, setGoalId] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    const ok = await onAdd({ content: content.trim(), goalId: goalId ? Number(goalId) : null });
    setBusy(false);
    if (ok) {
      setContent("");
      setGoalId("");
    }
  };

  return (
    <form className="plan-form" onSubmit={submit}>
      <input
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="新增計畫"
        aria-label="新增計畫"
        maxLength={500}
      />
      {goals.length > 0 && (
        <select value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="對應目標">
          <option value="">（不連結目標）</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {GOAL_TYPE_LABELS[g.type]}：{g.title}
            </option>
          ))}
        </select>
      )}
      <button type="submit" disabled={busy || !content.trim()}>
        新增
      </button>
    </form>
  );
}

function WeeklyPlans() {
  const { items: goals } = usePageContext();
  const [weekStart, setWeekStart] = useState(() => startOfWeek());
  const [plans, setPlans] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const load = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      setPlans(await api.fetchWeeklyPlans(weekStart));
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }, [weekStart]);

  useEffect(() => {
    load();
  }, [load]);

  // Runs an API call and reports failures above the board. Returns true on success.
  const attempt = async (fn) => {
    setActionError(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  };

  const addPlan = (dayOfWeek, { content, goalId }) =>
    attempt(async () => {
      const created = await api.createWeeklyPlan({ weekStart, dayOfWeek, content, goalId });
      setPlans((prev) => [...prev, created]);
    });

  const toggleDone = (plan) =>
    attempt(async () => {
      const updated = await api.updateWeeklyPlan(plan.id, { done: !plan.done });
      setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    });

  const removePlan = (plan) =>
    attempt(async () => {
      await api.deleteWeeklyPlan(plan.id);
      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
    });

  const openGoals = goals.filter((g) => !g.completed);
  const goalTitle = (id) => (goals.find((g) => g.id === id) || {}).title;
  const doneCount = plans.filter((p) => p.done).length;
  const thisWeek = startOfWeek();

  return (
    <div className="weekly-plans">
      <h1>每週計畫</h1>
      <div className="week-nav">
        <button type="button" onClick={() => setWeekStart(addDays(weekStart, -7))}>
          ← 上一週
        </button>
        <strong>
          {formatMonthDay(weekStart)} – {formatMonthDay(addDays(weekStart, 6))}
        </strong>
        <button type="button" onClick={() => setWeekStart(addDays(weekStart, 7))}>
          下一週 →
        </button>
        {weekStart !== thisWeek && (
          <button type="button" onClick={() => setWeekStart(thisWeek)}>
            本週
          </button>
        )}
      </div>

      {status === "loading" && <Loading />}
      {status === "error" && <ErrorMessage message={error} onRetry={load} />}
      <ErrorMessage message={actionError} />

      {status === "ready" && (
        <>
          <p>
            本週完成 {doneCount} / {plans.length} 項
          </p>
          <div className="week-grid">
            {DAY_LABELS.map((label, day) => (
              <section key={day} className="day-column">
                <h3>
                  {label} <small>{formatMonthDay(addDays(weekStart, day))}</small>
                </h3>
                <ul>
                  {plans
                    .filter((p) => p.dayOfWeek === day)
                    .map((plan) => (
                      <li key={plan.id} className={plan.done ? "plan-done" : ""}>
                        <label>
                          <input type="checkbox" checked={plan.done} onChange={() => toggleDone(plan)} />
                          {plan.content}
                        </label>
                        {plan.goalId && goalTitle(plan.goalId) && (
                          <small className="plan-goal">目標：{goalTitle(plan.goalId)}</small>
                        )}
                        <button
                          type="button"
                          className="danger"
                          aria-label={`刪除 ${plan.content}`}
                          onClick={() => removePlan(plan)}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                </ul>
                <AddPlanForm goals={openGoals} onAdd={(values) => addPlan(day, values)} />
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default WeeklyPlans;
