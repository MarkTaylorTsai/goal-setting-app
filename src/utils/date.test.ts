import { expect, test } from "vitest";
import { addDays, formatMonthDay, startOfWeek, toISODate } from "./date";

test("startOfWeek returns the Monday of the week", () => {
  expect(startOfWeek(new Date(2026, 11, 14))).toBe("2026-12-14"); // Monday
  expect(startOfWeek(new Date(2026, 11, 17))).toBe("2026-12-14"); // Thursday
  expect(startOfWeek(new Date(2026, 11, 20))).toBe("2026-12-14"); // Sunday
});

test("addDays crosses month and year boundaries", () => {
  expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  expect(addDays("2026-03-02", -7)).toBe("2026-02-23");
});

test("toISODate and formatMonthDay", () => {
  expect(toISODate(new Date(2026, 0, 5))).toBe("2026-01-05");
  expect(formatMonthDay("2026-01-05")).toBe("1/5");
});
