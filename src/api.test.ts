import { describe, expect, it, vi } from "vitest";
import { ApiError, request } from "./api";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("request", () => {
  it("sends JSON and builds the query string", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ id: 1 }));
    await request("POST", "/goals", { body: { title: "Run" } }, fetchMock);
    await request(
      "GET",
      "/weekly-plans",
      { query: { week: "2026-12-14", x: undefined } },
      fetchMock,
    );

    const [postUrl, postInit] = fetchMock.mock.calls[0];
    expect(postUrl).toBe("/api/goals");
    expect(postInit.method).toBe("POST");
    expect(postInit.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(postInit.body)).toEqual({ title: "Run" });
    expect(fetchMock.mock.calls[1][0]).toBe("/api/weekly-plans?week=2026-12-14");
  });

  it("returns undefined for 204", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(request("DELETE", "/goals/1", {}, fetchMock)).resolves.toBeUndefined();
  });

  it("uses the API's error message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ error: "title is required" }, 400));
    await expect(request("POST", "/goals", { body: {} }, fetchMock)).rejects.toMatchObject({
      message: "title is required",
      status: 400,
    });
  });

  it("explains when the API cannot be reached", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await request("GET", "/goals", {}, fetchMock).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toMatch(/無法連線到伺服器/);
  });
});
