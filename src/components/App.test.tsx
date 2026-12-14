import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { installFakeApi, makeGoal } from "../test/fakeApi";
import { startOfWeek } from "../utils/date";

// Chart.js needs a real canvas; show the data as text instead.
vi.mock("react-chartjs-2", () => ({
  Bar: ({ data }: { data: { datasets: { label: string; data: number[] }[] } }) => (
    <div data-testid="bar-chart">
      {data.datasets.map((d) => `${d.label}:${d.data.join(",")}`).join(" | ")}
    </div>
  ),
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("目標中心 (home page)", () => {
  it("adds a goal under its type", async () => {
    const { state } = installFakeApi();
    const user = userEvent.setup();
    renderAt("/");

    expect(await screen.findByText("還沒有每月目標")).toBeInTheDocument();
    await user.type(screen.getByLabelText("目標"), "  讀完一本書 ");
    await user.type(screen.getByLabelText("行動計畫"), "每天 20 頁");
    await user.selectOptions(screen.getByLabelText("目標類型"), "monthly");
    await user.click(screen.getByRole("button", { name: "添加目標" }));

    const monthly = (await screen.findByRole("heading", { name: "每月目標" })).closest("section")!;
    expect(await within(monthly).findByText("讀完一本書")).toBeInTheDocument();
    expect(state.goals[0]).toMatchObject({
      title: "讀完一本書",
      actionPlan: "每天 20 頁",
      type: "monthly",
    });
    expect(screen.getByLabelText("目標")).toHaveValue("");
  });

  it("validates an empty title without calling the API", async () => {
    const { fetchMock } = installFakeApi();
    const user = userEvent.setup();
    renderAt("/");
    await screen.findByText("還沒有每日目標");
    fetchMock.mockClear();

    await user.click(screen.getByRole("button", { name: "添加目標" }));
    expect(screen.getByRole("alert")).toHaveTextContent("請輸入目標");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("marks a goal achieved, hides it, shows it again and undoes it", async () => {
    installFakeApi({ goals: [makeGoal(1, { title: "早起", actionPlan: "6 點起床" })] });
    const user = userEvent.setup();
    renderAt("/");

    await user.click(await screen.findByRole("button", { name: "顯示行動計畫" }));
    expect(screen.getByText("6 點起床")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "目標達成" }));
    expect(await screen.findByText("還沒有每日目標")).toBeInTheDocument();

    await user.click(screen.getByLabelText(/顯示已達成的目標（1）/));
    await user.click(await screen.findByRole("button", { name: "復原" }));
    expect(await screen.findByRole("button", { name: "目標達成" })).toBeInTheDocument();
  });

  it("deletes a goal after confirmation", async () => {
    const { state } = installFakeApi({ goals: [makeGoal(1, { title: "戒糖" })] });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderAt("/");

    await user.click(await screen.findByRole("button", { name: "刪除" }));
    expect(await screen.findByText("還沒有每日目標")).toBeInTheDocument();
    expect(state.goals).toHaveLength(0);
  });

  it("shows a retry button when the API is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    renderAt("/");
    expect(await screen.findByRole("alert")).toHaveTextContent("無法連線到伺服器");
    expect(screen.getByRole("button", { name: "重試" })).toBeInTheDocument();
  });
});

describe("每週計畫 (weekly plans)", () => {
  it("adds an item linked to a goal, ticks it and deletes it", async () => {
    const { state } = installFakeApi({ goals: [makeGoal(1, { title: "跑步" })] });
    const user = userEvent.setup();
    renderAt("/plan");

    expect(await screen.findByText("本週完成 0 / 0 項")).toBeInTheDocument();
    const monday = screen.getByRole("heading", { name: /週一/ }).closest("section")!;
    await user.type(within(monday).getByLabelText("新增計畫"), "晨跑 3 公里");
    await user.selectOptions(within(monday).getByLabelText("對應目標"), "1");
    await user.click(within(monday).getByRole("button", { name: "新增" }));

    expect(await within(monday).findByText("晨跑 3 公里")).toBeInTheDocument();
    expect(within(monday).getByText("目標：跑步")).toBeInTheDocument();
    expect(state.plans[0]).toMatchObject({ weekStart: startOfWeek(), dayOfWeek: 0, goalId: 1 });

    await user.click(within(monday).getByRole("checkbox"));
    expect(await screen.findByText("本週完成 1 / 1 項")).toBeInTheDocument();

    await user.click(within(monday).getByRole("button", { name: "刪除 晨跑 3 公里" }));
    expect(await screen.findByText("本週完成 0 / 0 項")).toBeInTheDocument();
  });

  it("moves between weeks", async () => {
    const { fetchMock } = installFakeApi();
    const user = userEvent.setup();
    renderAt("/plan");
    await screen.findByText("本週完成 0 / 0 項");

    await user.click(screen.getByRole("button", { name: "下一週 →" }));
    await user.click(await screen.findByRole("button", { name: "本週" }));
    const weeks = fetchMock.mock.calls
      .map(([url]) => new URL(String(url), "http://localhost"))
      .filter((url) => url.pathname === "/api/weekly-plans")
      .map((url) => url.searchParams.get("week"));
    expect(weeks).toContain(startOfWeek());
    expect(new Set(weeks).size).toBe(2);
  });
  it("shows an error for the week and loads it again on retry", async () => {
    const { fetchMock } = installFakeApi();
    const realImpl = fetchMock.getMockImplementation()!;
    let failNext = true;
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).includes("/weekly-plans") && failNext) {
        failNext = false;
        return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 });
      }
      return realImpl(input, init);
    });
    const user = userEvent.setup();
    renderAt("/plan");

    expect(await screen.findByRole("alert")).toHaveTextContent("Internal server error");
    await user.click(screen.getByRole("button", { name: "重試" }));
    expect(await screen.findByText("本週完成 0 / 0 項")).toBeInTheDocument();
  });
});

describe("進度圖表 (chart)", () => {
  it("shows achieved vs. open goals per type and the completion rate", async () => {
    installFakeApi({
      goals: [
        makeGoal(1, { type: "daily", completed: true }),
        makeGoal(2, { type: "daily" }),
        makeGoal(3, { type: "monthly" }),
        makeGoal(4, { type: "halfYearly", completed: true }),
      ],
    });
    renderAt("/chart");
    expect(await screen.findByText("已達成 2 / 4 個目標（50%）")).toBeInTheDocument();
    expect(screen.getByTestId("bar-chart")).toHaveTextContent(
      "已達成:1,0,0,0,1 | 進行中:0,0,1,0,1",
    );
  });

  it("points to the home page when there are no goals", async () => {
    installFakeApi();
    renderAt("/chart");
    expect(
      await screen.findByRole("link", { name: "目標中心", hidden: false }),
    ).toBeInTheDocument();
  });
});

it("shows a not-found page for unknown routes", async () => {
  installFakeApi();
  renderAt("/nope");
  expect(screen.getByRole("heading", { name: "找不到頁面" })).toBeInTheDocument();
});
