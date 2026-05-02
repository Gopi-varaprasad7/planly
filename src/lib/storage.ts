// Supabase-backed data layer for the learning tracker.
// All data is per-user and protected by RLS.

import { supabase } from "@/integrations/supabase/client";
import type {
  AdHocTask,
  DailyCompletion,
  Plan,
  RecurringTask,
  Subtask,
} from "./types";

// ---------- helpers ----------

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

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not authenticated");
  return data.user.id;
}

// ---------- mappers (DB row <-> domain) ----------

const mapPlan = (r: any): Plan => ({
  id: r.id,
  title: r.title,
  description: r.description ?? undefined,
  category: r.category ?? undefined,
  startDate: r.start_date,
  targetEndDate: r.target_end_date,
  status: r.status,
  createdAt: r.created_at,
  hue: r.hue ?? undefined,
});

const mapSubtask = (r: any): Subtask => ({
  id: r.id,
  planId: r.plan_id,
  day: r.day,
  title: r.title,
  details: r.details ?? undefined,
  completed: r.completed,
  completedAt: r.completed_at ?? undefined,
  createdAt: r.created_at,
});

const mapRecurring = (r: any): RecurringTask => ({
  id: r.id,
  title: r.title,
  order: r.order,
  createdAt: r.created_at,
  archivedAt: r.archived_at ?? undefined,
});

const mapAdhoc = (r: any): AdHocTask => ({
  id: r.id,
  date: r.date,
  title: r.title,
  completed: r.completed,
  completedAt: r.completed_at ?? undefined,
});

const mapCompletion = (r: any): DailyCompletion => ({
  id: r.id,
  date: r.date,
  recurringTaskId: r.recurring_task_id,
  completedAt: r.completed_at,
});

// ---------- Plans ----------

export const plansRepo = {
  async list(): Promise<Plan[]> {
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapPlan);
  },
  async get(id: string): Promise<Plan | undefined> {
    const { data, error } = await supabase.from("plans").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? mapPlan(data) : undefined;
  },
  async add(input: Omit<Plan, "id" | "createdAt" | "status"> & { status?: Plan["status"] }): Promise<Plan> {
    const user_id = await uid();
    const { data, error } = await supabase
      .from("plans")
      .insert({
        user_id,
        title: input.title,
        description: input.description ?? null,
        category: input.category ?? null,
        start_date: input.startDate,
        target_end_date: input.targetEndDate,
        status: input.status ?? "active",
      })
      .select()
      .single();
    if (error) throw error;
    return mapPlan(data);
  },
  async update(id: string, patch: Partial<Plan>) {
    const dbPatch: any = {};
    if (patch.title !== undefined) dbPatch.title = patch.title;
    if (patch.description !== undefined) dbPatch.description = patch.description ?? null;
    if (patch.category !== undefined) dbPatch.category = patch.category ?? null;
    if (patch.startDate !== undefined) dbPatch.start_date = patch.startDate;
    if (patch.targetEndDate !== undefined) dbPatch.target_end_date = patch.targetEndDate;
    if (patch.status !== undefined) dbPatch.status = patch.status;
    const { error } = await supabase.from("plans").update(dbPatch).eq("id", id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from("plans").delete().eq("id", id);
    if (error) throw error;
  },
};

// ---------- Subtasks ----------

export const subtasksRepo = {
  async forPlan(planId: string): Promise<Subtask[]> {
    const { data, error } = await supabase
      .from("subtasks")
      .select("*")
      .eq("plan_id", planId)
      .order("day", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapSubtask);
  },
  async add(input: Omit<Subtask, "id" | "createdAt" | "completed">): Promise<Subtask> {
    const user_id = await uid();
    const { data, error } = await supabase
      .from("subtasks")
      .insert({
        user_id,
        plan_id: input.planId,
        day: input.day,
        title: input.title,
        details: input.details ?? null,
      })
      .select()
      .single();
    if (error) throw error;
    return mapSubtask(data);
  },
  async addMany(items: Omit<Subtask, "id" | "createdAt" | "completed">[]) {
    if (items.length === 0) return [];
    const user_id = await uid();
    const rows = items.map((s) => ({
      user_id,
      plan_id: s.planId,
      day: s.day,
      title: s.title,
      details: s.details ?? null,
    }));
    const { data, error } = await supabase.from("subtasks").insert(rows).select();
    if (error) throw error;
    return (data ?? []).map(mapSubtask);
  },
  async update(id: string, patch: Partial<Subtask>) {
    const dbPatch: any = {};
    if (patch.title !== undefined) dbPatch.title = patch.title;
    if (patch.details !== undefined) dbPatch.details = patch.details ?? null;
    if (patch.day !== undefined) dbPatch.day = patch.day;
    if (patch.completed !== undefined) {
      dbPatch.completed = patch.completed;
      dbPatch.completed_at = patch.completed ? new Date().toISOString() : null;
    }
    const { error } = await supabase.from("subtasks").update(dbPatch).eq("id", id);
    if (error) throw error;
  },
  async toggle(id: string, currentlyCompleted: boolean) {
    await this.update(id, { completed: !currentlyCompleted });
  },
  async remove(id: string) {
    const { error } = await supabase.from("subtasks").delete().eq("id", id);
    if (error) throw error;
  },
};

// ---------- Recurring habits ----------

export const recurringRepo = {
  async list(): Promise<RecurringTask[]> {
    const { data, error } = await supabase
      .from("recurring_tasks")
      .select("*")
      .is("archived_at", null)
      .order("order", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapRecurring);
  },
  async add(title: string): Promise<RecurringTask> {
    const user_id = await uid();
    const existing = await this.list();
    const { data, error } = await supabase
      .from("recurring_tasks")
      .insert({ user_id, title: title.trim(), order: existing.length })
      .select()
      .single();
    if (error) throw error;
    return mapRecurring(data);
  },
  async remove(id: string) {
    const { error } = await supabase.from("recurring_tasks").delete().eq("id", id);
    if (error) throw error;
  },
};

// ---------- Daily completions ----------

export const completionsRepo = {
  async forDate(date: string): Promise<DailyCompletion[]> {
    const { data, error } = await supabase
      .from("daily_completions")
      .select("*")
      .eq("date", date);
    if (error) throw error;
    return (data ?? []).map(mapCompletion);
  },
  async toggle(date: string, recurringTaskId: string) {
    const user_id = await uid();
    const { data: existing } = await supabase
      .from("daily_completions")
      .select("id")
      .eq("date", date)
      .eq("recurring_task_id", recurringTaskId)
      .maybeSingle();
    if (existing) {
      await supabase.from("daily_completions").delete().eq("id", existing.id);
    } else {
      await supabase.from("daily_completions").insert({
        user_id,
        date,
        recurring_task_id: recurringTaskId,
      });
    }
  },
};

// ---------- Ad-hoc tasks ----------

export const adhocRepo = {
  async forDate(date: string): Promise<AdHocTask[]> {
    const { data, error } = await supabase
      .from("adhoc_tasks")
      .select("*")
      .eq("date", date)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapAdhoc);
  },
  async add(date: string, title: string): Promise<AdHocTask> {
    const user_id = await uid();
    const { data, error } = await supabase
      .from("adhoc_tasks")
      .insert({ user_id, date, title: title.trim() })
      .select()
      .single();
    if (error) throw error;
    return mapAdhoc(data);
  },
  async toggle(id: string, currentlyCompleted: boolean) {
    const { error } = await supabase
      .from("adhoc_tasks")
      .update({
        completed: !currentlyCompleted,
        completed_at: !currentlyCompleted ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from("adhoc_tasks").delete().eq("id", id);
    if (error) throw error;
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
