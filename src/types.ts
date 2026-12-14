// Shapes returned by the API (see api/app.js toGoal / toPlan).

export type GoalType = "halfYearly" | "quarterly" | "monthly" | "weekly" | "daily";

export interface Goal {
  id: number;
  title: string;
  actionPlan: string;
  type: GoalType;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface NewGoal {
  title: string;
  actionPlan?: string;
  type: GoalType;
}

export type GoalChanges = Partial<Pick<Goal, "title" | "actionPlan" | "type" | "completed">>;

export interface WeeklyPlan {
  id: number;
  /** Monday of the week, YYYY-MM-DD */
  weekStart: string;
  /** 0 = Monday ... 6 = Sunday */
  dayOfWeek: number;
  content: string;
  done: boolean;
  goalId: number | null;
  createdAt: string;
}

export interface NewWeeklyPlan {
  weekStart: string;
  dayOfWeek: number;
  content: string;
  goalId?: number | null;
}

export type WeeklyPlanChanges = Partial<
  Pick<WeeklyPlan, "content" | "dayOfWeek" | "done" | "goalId">
>;
