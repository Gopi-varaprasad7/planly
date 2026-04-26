// Typed localStorage data layer. Swap implementations later (e.g., REST client) without touching UI.

import type { AdHocTask, DailyCompletion, DsaProblem, RecurringTask } from "./types";

const KEYS = {
  recurring: "tracker:recurring",
  adhoc: "tracker:adhoc",
  completions: "tracker:completions",
  problems: "tracker:problems",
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

// ---------- Recurring tasks ----------

export const recurringRepo = {
  list(): RecurringTask[] {
    return read<RecurringTask[]>(KEYS.recurring, []).filter((t) => !t.archivedAt);
  },
  all(): RecurringTask[] {
    return read<RecurringTask[]>(KEYS.recurring, []);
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
    write(
      KEYS.recurring,
      all.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    );
  },
  archive(id: string) {
    this.update(id, { archivedAt: new Date().toISOString() });
  },
  remove(id: string) {
    const all = read<RecurringTask[]>(KEYS.recurring, []);
    write(
      KEYS.recurring,
      all.filter((t) => t.id !== id),
    );
  },
};

// ---------- Daily completions (recurring) ----------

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
      write(
        KEYS.completions,
        all.filter((c) => c.id !== existing.id),
      );
    } else {
      write(KEYS.completions, [
        ...all,
        {
          id: uid(),
          date,
          recurringTaskId,
          completedAt: new Date().toISOString(),
        },
      ]);
    }
  },
  isDone(date: string, recurringTaskId: string) {
    return read<DailyCompletion[]>(KEYS.completions, []).some(
      (c) => c.date === date && c.recurringTaskId === recurringTaskId,
    );
  },
};

// ---------- Ad-hoc tasks ----------

export const adhocRepo = {
  forDate(date: string): AdHocTask[] {
    return read<AdHocTask[]>(KEYS.adhoc, []).filter((t) => t.date === date);
  },
  add(date: string, title: string): AdHocTask {
    const all = read<AdHocTask[]>(KEYS.adhoc, []);
    const task: AdHocTask = {
      id: uid(),
      date,
      title: title.trim(),
      completed: false,
    };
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
    write(
      KEYS.adhoc,
      all.filter((t) => t.id !== id),
    );
  },
};

// ---------- DSA problems ----------

export const problemsRepo = {
  list(): DsaProblem[] {
    return read<DsaProblem[]>(KEYS.problems, []);
  },
  add(input: Omit<DsaProblem, "id" | "solvedAt"> & { solvedAt?: string }): DsaProblem {
    const all = read<DsaProblem[]>(KEYS.problems, []);
    const p: DsaProblem = {
      id: uid(),
      solvedAt: input.solvedAt ?? new Date().toISOString(),
      ...input,
    };
    write(KEYS.problems, [p, ...all]);
    return p;
  },
  update(id: string, patch: Partial<DsaProblem>) {
    const all = read<DsaProblem[]>(KEYS.problems, []);
    write(
      KEYS.problems,
      all.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  },
  remove(id: string) {
    const all = read<DsaProblem[]>(KEYS.problems, []);
    write(
      KEYS.problems,
      all.filter((p) => p.id !== id),
    );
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

export const STORAGE_KEYS = KEYS;
