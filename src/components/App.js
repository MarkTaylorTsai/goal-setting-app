import "../App.css";
import React from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { PageContextProvider } from "../Contexts/PageContext";
import HomePage from "./HomePage";
import WeeklyPlans from "./WeeklyPlans";
import GoalChart from "./GoalChart";

function NotFound() {
  return (
    <div>
      <h1>找不到頁面</h1>
      <NavLink to="/">回到首頁</NavLink>
    </div>
  );
}

function App() {
  return (
    <PageContextProvider>
      <header className="app-header">
        <nav>
          <NavLink to="/" end>
            目標中心
          </NavLink>
          <NavLink to="/plan">每週計畫</NavLink>
          <NavLink to="/chart">進度圖表</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/plan" element={<WeeklyPlans />} />
          <Route path="/chart" element={<GoalChart />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </PageContextProvider>
  );
}

export default App;
