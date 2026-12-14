import type { GoalType } from "./types";

export interface GoalTypeOption {
  key: GoalType;
  label: string;
}

// Goal types, in display order. Keys match the `type` column in api/schema.sql.
export const GOAL_TYPES: GoalTypeOption[] = [
  { key: "halfYearly", label: "半年目標" },
  { key: "quarterly", label: "每季目標" },
  { key: "monthly", label: "每月目標" },
  { key: "weekly", label: "每周目標" },
  { key: "daily", label: "每日目標" },
];

export const GOAL_TYPE_LABELS = Object.fromEntries(
  GOAL_TYPES.map((t) => [t.key, t.label]),
) as Record<GoalType, string>;

// 0 = Monday ... 6 = Sunday, matching weekly_plans.day_of_week.
export const DAY_LABELS = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];
