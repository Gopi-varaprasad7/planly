// Core domain types for the Personal Learning Tracker.
// Everything is organized around Plans (e.g., "System Design — 90 days") and
// their day-by-day Subtasks.

export type PlanStatus = "active" | "paused" | "completed" | "archived";

export interface Plan {
  id: string;
  title: string; // e.g., "System Design Mastery"
  description?: string;
  /** Optional category/tag, e.g., "DSA", "System Design", "Davinci Resolve" */
  category?: string;
  /** ISO date the plan started (YYYY-MM-DD). */
  startDate: string;
  /** ISO target finish date (YYYY-MM-DD). */
  targetEndDate: string;
  status: PlanStatus;
  createdAt: string; // ISO
  /** Optional accent color hue (HSL hue 0-360) for the plan card. */
  hue?: number;
}

export interface Subtask {
  id: string;
  planId: string;
  /** Day number in the plan, starting at 1. */
  day: number;
  title: string;
  details?: string;
  completed: boolean;
  completedAt?: string; // ISO
  createdAt: string; // ISO
}

// ---- Daily habits (kept) ----

export interface RecurringTask {
  id: string;
  title: string;
  order: number;
  createdAt: string;
  archivedAt?: string;
}

export interface AdHocTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface DailyCompletion {
  id: string;
  date: string;
  recurringTaskId: string;
  completedAt: string;
}

export const PLAN_CATEGORIES = [
  "DSA",
  "System Design",
  "Davinci Resolve",
  "Frontend",
  "Backend",
  "Machine Learning",
  "Language",
  "Other",
] as const;
