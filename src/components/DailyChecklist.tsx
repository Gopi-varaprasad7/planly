import { useMemo, useState } from "react";
import { Plus, Settings2, Trash2, GripVertical } from "lucide-react";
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
import { useTrackerStore } from "@/hooks/use-tracker-store";
import { cn } from "@/lib/utils";

function StreakStrip() {
  const data = useTrackerStore(() => {
    const recurring = recurringRepo.list();
    const days: { date: string; pct: number; label: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const recurringDone = recurring.filter((r) => completionsRepo.isDone(iso, r.id)).length;
      const adhoc = adhocRepo.forDate(iso);
      const adhocDone = adhoc.filter((a) => a.completed).length;
      const total = recurring.length + adhoc.length;
      const done = recurringDone + adhocDone;
      const pct = total === 0 ? 0 : done / total;
      days.push({
        date: iso,
        pct,
        label: d.toLocaleDateString(undefined, { weekday: "short" })[0],
      });
    }
    return days;
  });

  return (
    <div className="flex items-end gap-1.5">
      {data.map((d) => (
        <div key={d.date} className="flex flex-col items-center gap-1.5">
          <div className="relative h-16 w-6 overflow-hidden rounded-md bg-muted">
            <div
              className="absolute bottom-0 left-0 right-0 gradient-primary transition-all"
              style={{ height: `${Math.max(d.pct * 100, d.pct > 0 ? 8 : 0)}%` }}
            />
          </div>
          <span className="text-[10px] text-muted-foreground">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function RecurringSettings() {
  const tasks = useTrackerStore(() => recurringRepo.list());
  const [title, setTitle] = useState("");

  const add = () => {
    if (!title.trim()) return;
    recurringRepo.add(title);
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
          <DialogDescription>
            These appear every day with fresh checkboxes.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            placeholder="e.g., Read 30 min"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <Button onClick={add} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
        <ul className="space-y-2">
          {tasks.length === 0 && (
            <li className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              No recurring tasks yet.
            </li>
          )}
          {tasks.map((t) => (
            <li
              key={t.id}
              className="flex items-center justify-between rounded-md border bg-card px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{t.title}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => recurringRepo.remove(t.id)}
                aria-label="Remove"
              >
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
  badge?: string;
}

function TaskRow({ title, done, onToggle, onRemove, badge }: RowProps) {
  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-all",
        done && "opacity-70",
      )}
    >
      <Checkbox checked={done} onCheckedChange={onToggle} className="h-5 w-5" />
      <span
        className={cn(
          "flex-1 text-sm transition-all",
          done && "text-muted-foreground line-through",
        )}
      >
        {title}
      </span>
      {badge && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {badge}
        </span>
      )}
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
  const date = todayISO();
  const [adhocTitle, setAdhocTitle] = useState("");

  const { recurring, adhoc, doneSet, percent } = useTrackerStore(() => {
    const recurring = recurringRepo.list();
    const adhoc = adhocRepo.forDate(date);
    const doneSet = new Set(completionsRepo.forDate(date).map((c) => c.recurringTaskId));
    const total = recurring.length + adhoc.length;
    const done = doneSet.size + adhoc.filter((a) => a.completed).length;
    const percent = total === 0 ? 0 : done / total;
    return { recurring, adhoc, doneSet, percent };
  });

  const total = recurring.length + adhoc.length;
  const completed = doneSet.size + adhoc.filter((a) => a.completed).length;

  const addAdhoc = () => {
    if (!adhocTitle.trim()) return;
    adhocRepo.add(date, adhocTitle);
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
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs text-muted-foreground">Last 7 days</span>
              <StreakStrip />
            </div>
          </div>

          <div className="space-y-4">
            {total === 0 && (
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
                    onToggle={() => completionsRepo.toggle(date, t.id)}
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
                  onToggle={() => adhocRepo.toggle(t.id)}
                  onRemove={() => adhocRepo.remove(t.id)}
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
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
