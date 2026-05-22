// Local-only data layer (demo mode). All data persists in localStorage.

import type {
  AdHocTask,
  DailyCompletion,
  Plan,
  RecurringTask,
  Subtask,
} from "./types";

// ---------- date helpers ----------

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

// ---------- localStorage backend ----------

const KEYS = {
  plans: "demo:plans",
  subtasks: "demo:subtasks",
  recurring: "demo:recurring",
  adhoc: "demo:adhoc",
  completions: "demo:completions",
};

const read = <T,>(k: string): T[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(k) ?? "[]") as T[];
  } catch {
    return [];
  }
};
const write = <T,>(k: string, v: T[]) => {
  window.localStorage.setItem(k, JSON.stringify(v));
};
const uid = () =>
  (globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2) + Date.now().toString(36));
const nowISO = () => new Date().toISOString();

// ---------- Plans ----------

export const plansRepo = {
  async list(): Promise<Plan[]> {
    return read<Plan>(KEYS.plans).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  async get(id: string): Promise<Plan | undefined> {
    return read<Plan>(KEYS.plans).find((p) => p.id === id);
  },
  async add(input: Omit<Plan, "id" | "createdAt" | "status"> & { status?: Plan["status"] }): Promise<Plan> {
    const plan: Plan = {
      id: uid(),
      createdAt: nowISO(),
      status: input.status ?? "active",
      title: input.title,
      description: input.description,
      category: input.category,
      startDate: input.startDate,
      targetEndDate: input.targetEndDate,
      hue: input.hue,
    };
    const all = read<Plan>(KEYS.plans);
    all.push(plan);
    write(KEYS.plans, all);
    return plan;
  },
  async update(id: string, patch: Partial<Plan>) {
    const all = read<Plan>(KEYS.plans).map((p) => (p.id === id ? { ...p, ...patch } : p));
    write(KEYS.plans, all);
  },
  async remove(id: string) {
    write(KEYS.plans, read<Plan>(KEYS.plans).filter((p) => p.id !== id));
    write(KEYS.subtasks, read<Subtask>(KEYS.subtasks).filter((s) => s.planId !== id));
  },
};

// ---------- Subtasks ----------

export const subtasksRepo = {
  async forPlan(planId: string): Promise<Subtask[]> {
    return read<Subtask>(KEYS.subtasks)
      .filter((s) => s.planId === planId)
      .sort((a, b) => a.day - b.day || (a.createdAt < b.createdAt ? -1 : 1));
  },
  async add(input: Omit<Subtask, "id" | "createdAt" | "completed">): Promise<Subtask> {
    const s: Subtask = {
      id: uid(),
      createdAt: nowISO(),
      completed: false,
      planId: input.planId,
      day: input.day,
      title: input.title,
      details: input.details,
    };
    const all = read<Subtask>(KEYS.subtasks);
    all.push(s);
    write(KEYS.subtasks, all);
    return s;
  },
  async addMany(items: Omit<Subtask, "id" | "createdAt" | "completed">[]) {
    const all = read<Subtask>(KEYS.subtasks);
    const added: Subtask[] = items.map((i) => ({
      id: uid(),
      createdAt: nowISO(),
      completed: false,
      ...i,
    }));
    write(KEYS.subtasks, [...all, ...added]);
    return added;
  },
  async update(id: string, patch: Partial<Subtask>) {
    const all = read<Subtask>(KEYS.subtasks).map((s) => {
      if (s.id !== id) return s;
      const next = { ...s, ...patch };
      if (patch.completed !== undefined) {
        next.completedAt = patch.completed ? nowISO() : undefined;
      }
      return next;
    });
    write(KEYS.subtasks, all);
  },
  async toggle(id: string, currentlyCompleted: boolean) {
    await this.update(id, { completed: !currentlyCompleted });
  },
  async remove(id: string) {
    write(KEYS.subtasks, read<Subtask>(KEYS.subtasks).filter((s) => s.id !== id));
  },
};

// ---------- Recurring habits ----------

export const recurringRepo = {
  async list(): Promise<RecurringTask[]> {
    return read<RecurringTask>(KEYS.recurring)
      .filter((t) => !t.archivedAt)
      .sort((a, b) => a.order - b.order);
  },
  async add(title: string): Promise<RecurringTask> {
    const all = read<RecurringTask>(KEYS.recurring);
    const t: RecurringTask = {
      id: uid(),
      title: title.trim(),
      order: all.filter((x) => !x.archivedAt).length,
      createdAt: nowISO(),
    };
    write(KEYS.recurring, [...all, t]);
    return t;
  },
  async remove(id: string) {
    write(KEYS.recurring, read<RecurringTask>(KEYS.recurring).filter((t) => t.id !== id));
  },
};

// ---------- Daily completions ----------

export const completionsRepo = {
  async forDate(date: string): Promise<DailyCompletion[]> {
    return read<DailyCompletion>(KEYS.completions).filter((c) => c.date === date);
  },
  async toggle(date: string, recurringTaskId: string) {
    const all = read<DailyCompletion>(KEYS.completions);
    const idx = all.findIndex((c) => c.date === date && c.recurringTaskId === recurringTaskId);
    if (idx >= 0) {
      all.splice(idx, 1);
    } else {
      all.push({ id: uid(), date, recurringTaskId, completedAt: nowISO() });
    }
    write(KEYS.completions, all);
  },
};

// ---------- Ad-hoc tasks ----------

export const adhocRepo = {
  async forDate(date: string): Promise<AdHocTask[]> {
    return read<AdHocTask>(KEYS.adhoc).filter((a) => a.date === date);
  },
  async add(date: string, title: string): Promise<AdHocTask> {
    const a: AdHocTask = { id: uid(), date, title: title.trim(), completed: false };
    const all = read<AdHocTask>(KEYS.adhoc);
    write(KEYS.adhoc, [...all, a]);
    return a;
  },
  async toggle(id: string, currentlyCompleted: boolean) {
    const all = read<AdHocTask>(KEYS.adhoc).map((a) =>
      a.id === id
        ? { ...a, completed: !currentlyCompleted, completedAt: !currentlyCompleted ? nowISO() : undefined }
        : a,
    );
    write(KEYS.adhoc, all);
  },
  async remove(id: string) {
    write(KEYS.adhoc, read<AdHocTask>(KEYS.adhoc).filter((a) => a.id !== id));
  },
};

// ---------- Theme ----------

const THEME_KEY = "tracker:theme";
export const themeRepo = {
  get(): "dark" | "light" {
    if (typeof window === "undefined") return "dark";
    return (window.localStorage.getItem(THEME_KEY) as "dark" | "light") ?? "dark";
  },
  set(t: "dark" | "light") {
    window.localStorage.setItem(THEME_KEY, t);
  },
};

// ---------- Plan progress ----------

export interface PlanProgress {
  total: number;
  completed: number;
  percent: number;
  expectedDay: number;
  durationDays: number;
  currentDay: number;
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
  const currentDay = subtasks.filter((s) => s.completed).reduce((m, s) => Math.max(m, s.day), 0);

  let pace: PlanProgress["pace"];
  if (completed === 0 && expectedDay <= 1) pace = "not-started";
  else {
    const expectedCompleted = total > 0 ? Math.round((expectedDay / durationDays) * total) : 0;
    if (completed >= expectedCompleted + 1) pace = "ahead";
    else if (completed <= expectedCompleted - 2) pace = "behind";
    else pace = "on-track";
  }

  return { total, completed, percent, expectedDay, durationDays, currentDay, pace };
}
