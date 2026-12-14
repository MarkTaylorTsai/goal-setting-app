import { Link } from "react-router";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import type { ChartOptions } from "chart.js";
import { usePageContext } from "../context/PageContext";
import { GOAL_TYPES } from "../constants";
import { groupByType } from "../state/goalReducer";
import { ErrorMessage, Loading } from "./StatusMessage";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

// Achieved vs. open goals for each goal type.
function GoalChart() {
  const { items, status, error, reload } = usePageContext();

  if (status === "loading" || status === "idle") return <Loading />;
  if (status === "error") return <ErrorMessage message={error} onRetry={reload} />;

  const groups = groupByType(items, GOAL_TYPES);
  const done = GOAL_TYPES.map((t) => groups[t.key].filter((g) => g.completed).length);
  const open = GOAL_TYPES.map((t) => groups[t.key].filter((g) => !g.completed).length);
  const total = items.length;
  const doneTotal = done.reduce((a, b) => a + b, 0);

  const data = {
    labels: GOAL_TYPES.map((t) => t.label),
    datasets: [
      { label: "已達成", data: done, backgroundColor: "#2e7d32" },
      { label: "進行中", data: open, backgroundColor: "#90a4ae" },
    ],
  };
  const options: ChartOptions<"bar"> = {
    responsive: true,
    plugins: { legend: { position: "bottom" } },
    scales: {
      x: { stacked: true },
      y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } },
    },
  };

  return (
    <div className="chart-page">
      <h1>進度圖表</h1>
      {total === 0 ? (
        <p className="empty">
          還沒有任何目標，先到 <Link to="/">目標中心</Link> 新增吧。
        </p>
      ) : (
        <>
          <p>
            已達成 {doneTotal} / {total} 個目標（{Math.round((doneTotal / total) * 100)}%）
          </p>
          <div className="chart-container">
            <Bar data={data} options={options} aria-label="各類目標達成數量" role="img" />
          </div>
        </>
      )}
    </div>
  );
}

export default GoalChart;
