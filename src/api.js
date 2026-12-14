import axios from "axios";

// Base URL of the Express API (see api/). Override with REACT_APP_API_URL in
// a .env.local file, e.g. REACT_APP_API_URL=http://localhost:7000
const API_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:7000";

const request = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
});

// Turn every failure into an Error whose message can be shown to the user.
request.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      (error.response && error.response.data && error.response.data.error) ||
      (error.request && !error.response ? "無法連線到伺服器，請確認 API 已啟動" : null) ||
      error.message ||
      "發生錯誤，請稍後再試";
    return Promise.reject(new Error(message));
  }
);

const data = (promise) => promise.then((res) => res.data);

// Goals
export const fetchGoals = () => data(request.get("/goals"));
export const createGoal = (goal) => data(request.post("/goals", goal));
export const updateGoal = (id, changes) => data(request.patch(`/goals/${id}`, changes));
export const deleteGoal = (id) => data(request.delete(`/goals/${id}`));

// Weekly plans
export const fetchWeeklyPlans = (weekStart) =>
  data(request.get("/weekly-plans", { params: { week: weekStart } }));
export const createWeeklyPlan = (plan) => data(request.post("/weekly-plans", plan));
export const updateWeeklyPlan = (id, changes) =>
  data(request.patch(`/weekly-plans/${id}`, changes));
export const deleteWeeklyPlan = (id) => data(request.delete(`/weekly-plans/${id}`));
