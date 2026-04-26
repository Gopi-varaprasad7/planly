// Core domain types for the Personal Daily Progress & DSA Tracker.

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface RecurringTask {
  id: string;
  title: string;
  order: number;
  createdAt: string; // ISO
  archivedAt?: string;
}

export interface AdHocTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  completed: boolean;
  completedAt?: string;
}

/** Completion of a recurring task on a given date. */
export interface DailyCompletion {
  id: string;
  date: string; // YYYY-MM-DD
  recurringTaskId: string;
  completedAt: string;
}

export interface DsaProblem {
  id: string;
  name: string;
  topics: string[];
  difficulty: Difficulty;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  url?: string;
  solvedAt: string; // ISO
}

export const DEFAULT_TOPICS = [
  "Arrays",
  "Strings",
  "Hash Map",
  "Two Pointers",
  "Sliding Window",
  "Binary Search",
  "Stack",
  "Queue",
  "Linked List",
  "Trees",
  "Graphs",
  "DP",
  "Greedy",
  "Backtracking",
  "Bit Manipulation",
  "Math",
  "Heap",
  "Trie",
] as const;
