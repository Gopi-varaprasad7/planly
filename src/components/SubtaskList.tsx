import { useMemo, useState } from "react";
import { Plus, Trash2, Pencil, Check, X, ChevronRight, ChevronDown, Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { subtasksRepo } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { Subtask } from "@/lib/types";

function SubtaskRow({ subtask }: { subtask: Subtask }) {
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(subtask.title);
  const [details, setDetails] = useState(subtask.details ?? "");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["subtasks", subtask.planId] });

  const updateMut = useMutation({
    mutationFn: (patch: Partial<Subtask>) => subtasksRepo.update(subtask.id, patch),
    onSuccess: invalidate,
  });
  const toggleMut = useMutation({
    mutationFn: () => subtasksRepo.toggle(subtask.id, subtask.completed),
    onSuccess: invalidate,
  });
  const removeMut = useMutation({
    mutationFn: () => subtasksRepo.remove(subtask.id),
    onSuccess: invalidate,
  });

  const save = () => {
    if (!title.trim()) return;
    updateMut.mutate({ title: title.trim(), details: details.trim() || undefined });
    setEditing(false);
  };
  const cancel = () => {
    setTitle(subtask.title);
    setDetails(subtask.details ?? "");
    setEditing(false);
  };

  const hasDetails = !!subtask.details;

  return (
    <div className={cn("group rounded-lg border bg-card transition-all", subtask.completed && "opacity-70")}>
      <div className="flex items-start gap-3 px-3 py-2.5">
        <Checkbox
          checked={subtask.completed}
          onCheckedChange={() => toggleMut.mutate()}
          className="mt-1 h-5 w-5"
        />
        <div className="flex w-12 shrink-0 flex-col items-center pt-0.5">
          <span className="text-[10px] font-medium uppercase text-muted-foreground">Day</span>
          <span className="text-sm font-semibold tabular-nums">{subtask.day}</span>
        </div>
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="space-y-2">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8" />
              <Textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Details (optional)"
                rows={2}
                className="text-sm"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={save} className="h-7 gap-1">
                  <Check className="h-3.5 w-3.5" /> Save
                </Button>
                <Button size="sm" variant="ghost" onClick={cancel} className="h-7 gap-1">
                  <X className="h-3.5 w-3.5" /> Cancel
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => hasDetails && setExpanded((v) => !v)}
              className={cn("block w-full text-left", hasDetails ? "cursor-pointer" : "cursor-default")}
            >
              <div className="flex items-center gap-1.5">
                {hasDetails && (
                  expanded ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                            : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                <span className={cn("text-sm", subtask.completed && "text-muted-foreground line-through")}>
                  {subtask.title}
                </span>
              </div>
              {hasDetails && expanded && (
                <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground">
                  {subtask.details}
                </p>
              )}
            </button>
          )}
        </div>
        {!editing && (
          <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditing(true)} aria-label="Edit">
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeMut.mutate()} aria-label="Delete">
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function SubtaskList({ planId }: { planId: string }) {
  const qc = useQueryClient();
  const { data: subs = [], isLoading } = useQuery({
    queryKey: ["subtasks", planId],
    queryFn: () => subtasksRepo.forPlan(planId),
  });

  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDetails, setNewDetails] = useState("");
  const [filter, setFilter] = useState<"all" | "todo" | "done">("all");

  const nextDay = useMemo(
    () => (subs.length === 0 ? 1 : Math.max(...subs.map((s) => s.day)) + 1),
    [subs],
  );
  const [newDay, setNewDay] = useState(nextDay);

  const addMut = useMutation({
    mutationFn: () =>
      subtasksRepo.add({
        planId,
        day: newDay || nextDay,
        title: newTitle.trim(),
        details: newDetails.trim() || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subtasks", planId] });
      setNewTitle("");
      setNewDetails("");
      setNewDay((d) => d + 1);
      setAdding(false);
    },
  });

  const filtered = subs.filter((s) =>
    filter === "all" ? true : filter === "done" ? s.completed : !s.completed,
  );

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    addMut.mutate();
  };

  if (isLoading) {
    return (
      <div className="grid place-items-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (subs.length === 0 && !adding) {
    return (
      <Card className="shadow-card">
        <CardContent className="space-y-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            No subtasks yet. Add the first day's task to get started.
          </p>
          <Button onClick={() => { setNewDay(1); setAdding(true); }} className="gap-2">
            <Plus className="h-4 w-4" /> Add first task
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-md border bg-muted/40 p-0.5 text-xs">
          {(["all", "todo", "done"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded px-3 py-1 capitalize transition-colors",
                filter === f
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => { setNewDay(nextDay); setAdding(true); }}
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" /> Add subtask
        </Button>
      </div>

      {adding && (
        <Card className="border-primary/40 shadow-card">
          <CardContent className="space-y-3 pt-4">
            <div className="flex gap-2">
              <div className="w-20">
                <label className="text-[10px] font-medium uppercase text-muted-foreground">Day</label>
                <Input
                  type="number"
                  min={1}
                  value={newDay}
                  onChange={(e) => setNewDay(Number(e.target.value))}
                  className="h-9"
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-medium uppercase text-muted-foreground">Title</label>
                <Input
                  placeholder="What will you do this day?"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleAdd()}
                  autoFocus
                  className="h-9"
                />
              </div>
            </div>
            <Textarea
              placeholder="Details (optional)"
              value={newDetails}
              onChange={(e) => setNewDetails(e.target.value)}
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
              <Button size="sm" onClick={handleAdd} disabled={addMut.isPending}>Add</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {filtered.map((s) => (
          <SubtaskRow key={s.id} subtask={s} />
        ))}
        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">No tasks match this filter.</p>
        )}
      </div>
    </div>
  );
}
