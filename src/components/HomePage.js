import React, { useState } from "react";
import GoalForm from "./GoalForm";
import GoalItem from "./GoalItem";
import { usePageContext } from "../Contexts/PageContext";
import { GOAL_TYPES } from "../constants";
import { groupByType } from "../state/goalReducer";
import { ErrorMessage, Loading } from "./StatusMessage";
import styles from "../layout/HomePage.module.css";

function HomePage() {
  const { items, status, error, reload } = usePageContext();
  const [showCompleted, setShowCompleted] = useState(false);
  const visible = showCompleted ? items : items.filter((goal) => !goal.completed);
  const groups = groupByType(visible, GOAL_TYPES);
  const completedCount = items.filter((goal) => goal.completed).length;

  return (
    <div className={styles["centered-content"]}>
      <h1>目標中心</h1>
      <GoalForm />

      {status === "loading" && <Loading />}
      {status === "error" && <ErrorMessage message={error} onRetry={reload} />}

      {status === "ready" && (
        <>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
            />
            顯示已達成的目標（{completedCount}）
          </label>
          {GOAL_TYPES.map((t) => (
            <section key={t.key}>
              <h3>{t.label}</h3>
              {groups[t.key].length === 0 ? (
                <p className="empty">還沒有{t.label}</p>
              ) : (
                <ul>
                  {groups[t.key].map((goal) => (
                    <GoalItem key={goal.id} goal={goal} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

export default HomePage;
