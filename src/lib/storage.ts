// Typed localStorage data layer. Swap implementations later (e.g., REST client) without touching UI.

import type {
  AdHocTask,
  DailyCompletion,
  Plan,
  RecurringTask,
  Subtask,
} from "./types";

const KEYS = {
  recurring: "tracker:recurring",
  adhoc: "tracker:adhoc",
  completions: "tracker:completions",
  plans: "tracker:plans",
  subtasks: "tracker:subtasks",
  theme: "tracker:theme",
} as const;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("tracker:change", { detail: { key } }));
  } catch {
    /* noop */
  }
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const addDaysISO = (iso: string, days: number) => {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (a: string, b: string) => {
  const ms = new Date(b + "T00:00:00").getTime() - new Date(a + "T00:00:00").getTime();
  return Math.round(ms / 86400000);
};

// ---------- Plans ----------

export const plansRepo = {
  list(): Plan[] {
    return read<Plan[]>(KEYS.plans, []);
  },
  get(id: string): Plan | undefined {
    return this.list().find((p) => p.id === id);
  },
  add(input: Omit<Plan, "id" | "createdAt" | "status"> & { status?: Plan["status"] }): Plan {
    const all = this.list();
    const plan: Plan = {
      id: uid(),
      createdAt: new Date().toISOString(),
      status: input.status ?? "active",
      ...input,
    };
    write(KEYS.plans, [plan, ...all]);
    return plan;
  },
  update(id: string, patch: Partial<Plan>) {
    const all = this.list();
    write(
      KEYS.plans,
      all.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  },
  remove(id: string) {
    write(KEYS.plans, this.list().filter((p) => p.id !== id));
    // Also drop subtasks
    write(KEYS.subtasks, subtasksRepo.all().filter((s) => s.planId !== id));
  },
};

// ---------- Subtasks ----------

export const subtasksRepo = {
  all(): Subtask[] {
    return read<Subtask[]>(KEYS.subtasks, []);
  },
  forPlan(planId: string): Subtask[] {
    return this.all()
      .filter((s) => s.planId === planId)
      .sort((a, b) => a.day - b.day || a.createdAt.localeCompare(b.createdAt));
  },
  add(input: Omit<Subtask, "id" | "createdAt" | "completed">): Subtask {
    const all = this.all();
    const s: Subtask = {
      id: uid(),
      createdAt: new Date().toISOString(),
      completed: false,
      ...input,
    };
    write(KEYS.subtasks, [...all, s]);
    return s;
  },
  addMany(items: Omit<Subtask, "id" | "createdAt" | "completed">[]) {
    const all = this.all();
    const created: Subtask[] = items.map((input) => ({
      id: uid(),
      createdAt: new Date().toISOString(),
      completed: false,
      ...input,
    }));
    write(KEYS.subtasks, [...all, ...created]);
    return created;
  },
  update(id: string, patch: Partial<Subtask>) {
    const all = this.all();
    write(
      KEYS.subtasks,
      all.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
  },
  toggle(id: string) {
    const all = this.all();
    write(
      KEYS.subtasks,
      all.map((s) =>
        s.id === id
          ? {
              ...s,
              completed: !s.completed,
              completedAt: !s.completed ? new Date().toISOString() : undefined,
            }
          : s,
      ),
    );
  },
  remove(id: string) {
    write(KEYS.subtasks, this.all().filter((s) => s.id !== id));
  },
  removeForPlan(planId: string) {
    write(KEYS.subtasks, this.all().filter((s) => s.planId !== planId));
  },
};

// ---------- Daily habits (unchanged shape) ----------

export const recurringRepo = {
  list(): RecurringTask[] {
    return read<RecurringTask[]>(KEYS.recurring, []).filter((t) => !t.archivedAt);
  },
  add(title: string): RecurringTask {
    const all = read<RecurringTask[]>(KEYS.recurring, []);
    const task: RecurringTask = {
      id: uid(),
      title: title.trim(),
      order: all.length,
      createdAt: new Date().toISOString(),
    };
    write(KEYS.recurring, [...all, task]);
    return task;
  },
  update(id: string, patch: Partial<RecurringTask>) {
    const all = read<RecurringTask[]>(KEYS.recurring, []);
    write(KEYS.recurring, all.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  },
  remove(id: string) {
    const all = read<RecurringTask[]>(KEYS.recurring, []);
    write(KEYS.recurring, all.filter((t) => t.id !== id));
  },
};

export const completionsRepo = {
  forDate(date: string): DailyCompletion[] {
    return read<DailyCompletion[]>(KEYS.completions, []).filter((c) => c.date === date);
  },
  all(): DailyCompletion[] {
    return read<DailyCompletion[]>(KEYS.completions, []);
  },
  toggle(date: string, recurringTaskId: string) {
    const all = read<DailyCompletion[]>(KEYS.completions, []);
    const existing = all.find((c) => c.date === date && c.recurringTaskId === recurringTaskId);
    if (existing) {
      write(KEYS.completions, all.filter((c) => c.id !== existing.id));
    } else {
      write(KEYS.completions, [
        ...all,
        { id: uid(), date, recurringTaskId, completedAt: new Date().toISOString() },
      ]);
    }
  },
  isDone(date: string, recurringTaskId: string) {
    return read<DailyCompletion[]>(KEYS.completions, []).some(
      (c) => c.date === date && c.recurringTaskId === recurringTaskId,
    );
  },
};

export const adhocRepo = {
  forDate(date: string): AdHocTask[] {
    return read<AdHocTask[]>(KEYS.adhoc, []).filter((t) => t.date === date);
  },
  add(date: string, title: string): AdHocTask {
    const all = read<AdHocTask[]>(KEYS.adhoc, []);
    const task: AdHocTask = { id: uid(), date, title: title.trim(), completed: false };
    write(KEYS.adhoc, [...all, task]);
    return task;
  },
  toggle(id: string) {
    const all = read<AdHocTask[]>(KEYS.adhoc, []);
    write(
      KEYS.adhoc,
      all.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t,
      ),
    );
  },
  remove(id: string) {
    const all = read<AdHocTask[]>(KEYS.adhoc, []);
    write(KEYS.adhoc, all.filter((t) => t.id !== id));
  },
};

// ---------- Theme ----------

export const themeRepo = {
  get(): "dark" | "light" {
    return read<"dark" | "light">(KEYS.theme, "dark");
  },
  set(t: "dark" | "light") {
    write(KEYS.theme, t);
  },
};

// ---------- Plan helpers ----------

export interface PlanProgress {
  total: number;
  completed: number;
  percent: number;
  /** How many days "should" have passed since startDate (cap at total duration). */
  expectedDay: number;
  /** Total days in plan from startDate to targetEndDate inclusive. */
  durationDays: number;
  /** Last completed subtask's day, or 0. */
  currentDay: number;
  /** ahead/behind/on-track relative to expectedDay vs currentDay (by completed count). */
  pace: "ahead" | "on-track" | "behind" | "not-started";
}

export function planProgress(plan: Plan, subtasks: Subtask[]): PlanProgress {
  const total = subtasks.length;
  const completed = subtasks.filter((s) => s.completed).length;
  const percent = total === 0 ? 0 : completed / total;
  const today = todayISO();
  const durationDays = Math.max(1, daysBetween(plan.startDate, plan.targetEndDate) + 1);
  const elapsed = Math.max(0, daysBetween(plan.startDate, today) + 1);
  const expectedDay = Math.min(elapsed, durationDays);
  const currentDay =
    subtasks
      .filter((s) => s.completed)
      .reduce((max, s) => Math.max(max, s.day), 0) || 0;

  let pace: PlanProgress["pace"] = "on-track";
  if (completed === 0 && expectedDay <= 1) pace = "not-started";
  else {
    const expectedCompleted = total > 0 ? Math.round((expectedDay / durationDays) * total) : 0;
    if (completed >= expectedCompleted + 1) pace = "ahead";
    else if (completed <= expectedCompleted - 2) pace = "behind";
    else pace = "on-track";
  }

  return { total, completed, percent, expectedDay, durationDays, currentDay, pace };
}

export const STORAGE_KEYS = KEYS;
