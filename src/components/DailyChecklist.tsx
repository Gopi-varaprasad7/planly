import { useState } from "react";
import { Plus, Settings2, Trash2, GripVertical, Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProgressRing } from "@/components/ProgressRing";
import {
  adhocRepo,
  completionsRepo,
  recurringRepo,
  todayISO,
} from "@/lib/storage";
import { cn } from "@/lib/utils";

function RecurringSettings() {
  const qc = useQueryClient();
  const { data: tasks = [] } = useQuery({
    queryKey: ["recurring"],
    queryFn: () => recurringRepo.list(),
  });
  const [title, setTitle] = useState("");

  const addMut = useMutation({
    mutationFn: (t: string) => recurringRepo.add(t),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recurring"] }),
  });
  const removeMut = useMutation({
    mutationFn: (id: string) => recurringRepo.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recurring"] }),
  });

  const add = () => {
    if (!title.trim()) return;
    addMut.mutate(title);
    setTitle("");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings2 className="h-4 w-4" />
          Recurring
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Recurring tasks</DialogTitle>
          <DialogDescription>These appear every day with fresh checkboxes.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            placeholder="e.g., Read 30 min"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <Button onClick={add} className="gap-1.5">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
        <ul className="space-y-2">
          {tasks.length === 0 && (
            <li className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              No recurring tasks yet.
            </li>
          )}
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center justify-between rounded-md border bg-card px-3 py-2">
              <div className="flex items-center gap-2">
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{t.title}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeMut.mutate(t.id)} aria-label="Remove">
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

interface RowProps {
  title: string;
  done: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}

function TaskRow({ title, done, onToggle, onRemove }: RowProps) {
  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-all",
        done && "opacity-70",
      )}
    >
      <Checkbox checked={done} onCheckedChange={onToggle} className="h-5 w-5" />
      <span className={cn("flex-1 text-sm transition-all", done && "text-muted-foreground line-through")}>
        {title}
      </span>
      {onRemove && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={onRemove}
          aria-label="Remove"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

export function DailyChecklist() {
  const qc = useQueryClient();
  const date = todayISO();
  const [adhocTitle, setAdhocTitle] = useState("");

  const { data: recurring = [], isLoading: rLoading } = useQuery({
    queryKey: ["recurring"],
    queryFn: () => recurringRepo.list(),
  });
  const { data: completions = [] } = useQuery({
    queryKey: ["completions", date],
    queryFn: () => completionsRepo.forDate(date),
  });
  const { data: adhoc = [], isLoading: aLoading } = useQuery({
    queryKey: ["adhoc", date],
    queryFn: () => adhocRepo.forDate(date),
  });

  const toggleCompletion = useMutation({
    mutationFn: (id: string) => completionsRepo.toggle(date, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["completions", date] }),
  });
  const toggleAdhoc = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => adhocRepo.toggle(id, done),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adhoc", date] }),
  });
  const addAdhocMut = useMutation({
    mutationFn: (t: string) => adhocRepo.add(date, t),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adhoc", date] }),
  });
  const removeAdhocMut = useMutation({
    mutationFn: (id: string) => adhocRepo.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adhoc", date] }),
  });

  const doneSet = new Set(completions.map((c) => c.recurringTaskId));
  const total = recurring.length + adhoc.length;
  const completed = doneSet.size + adhoc.filter((a) => a.completed).length;
  const percent = total === 0 ? 0 : completed / total;

  const addAdhoc = () => {
    if (!adhocTitle.trim()) return;
    addAdhocMut.mutate(adhocTitle);
    setAdhocTitle("");
  };

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Today's Checklist</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {completed} of {total} complete
          </p>
        </div>
        <RecurringSettings />
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-4">
            <ProgressRing value={percent} sublabel={`${completed}/${total}`} />
          </div>

          <div className="space-y-4">
            {(rLoading || aLoading) && (
              <div className="grid place-items-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}

            {!rLoading && !aLoading && total === 0 && (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Add a recurring task or a quick to-do to get started.
              </div>
            )}

            {recurring.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Recurring
                </h3>
                {recurring.map((t) => (
                  <TaskRow
                    key={t.id}
                    title={t.title}
                    done={doneSet.has(t.id)}
                    onToggle={() => toggleCompletion.mutate(t.id)}
                  />
                ))}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Today only
              </h3>
              {adhoc.map((t) => (
                <TaskRow
                  key={t.id}
                  title={t.title}
                  done={t.completed}
                  onToggle={() => toggleAdhoc.mutate({ id: t.id, done: t.completed })}
                  onRemove={() => removeAdhocMut.mutate(t.id)}
                />
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Add a task for today…"
                  value={adhocTitle}
                  onChange={(e) => setAdhocTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addAdhoc()}
                />
                <Button onClick={addAdhoc} className="gap-1.5">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
