import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { format } from "date-fns";
import { ArrowLeft, Calendar, Target, Trash2, Pencil, Check, X, Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ProgressRing } from "@/components/ProgressRing";
import { SubtaskList } from "@/components/SubtaskList";
import { plansRepo, planProgress, subtasksRepo, todayISO, daysBetween } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const paceStyles: Record<string, string> = {
  ahead: "bg-success/15 text-success",
  "on-track": "bg-primary/15 text-primary",
  behind: "bg-destructive/15 text-destructive",
  "not-started": "bg-muted text-muted-foreground",
};

const paceLabel: Record<string, string> = {
  ahead: "Ahead of schedule",
  "on-track": "On track",
  behind: "Behind schedule",
  "not-started": "Not started",
};

export default function PlanDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: plan, isLoading } = useQuery({
    queryKey: ["plan", id],
    queryFn: () => plansRepo.get(id),
  });
  const { data: subs = [] } = useQuery({
    queryKey: ["subtasks", id],
    queryFn: () => subtasksRepo.forPlan(id),
    enabled: !!plan,
  });

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const updateMut = useMutation({
    mutationFn: (patch: { title: string; description?: string }) => plansRepo.update(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plan", id] });
      qc.invalidateQueries({ queryKey: ["plans"] });
      setEditing(false);
      toast.success("Plan updated");
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => plansRepo.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plans"] });
      toast.success("Plan deleted");
      navigate("/");
    },
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="space-y-4 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Card><CardContent className="py-10 text-center text-muted-foreground">Plan not found.</CardContent></Card>
      </div>
    );
  }

  const prog = planProgress(plan, subs);
  const today = todayISO();
  const daysLeft = daysBetween(today, plan.targetEndDate);
  const hue = plan.hue ?? 239;

  const startEdit = () => {
    setTitle(plan.title);
    setDescription(plan.description ?? "");
    setEditing(true);
  };

  const saveEdits = () => {
    if (!title.trim()) {
      toast.error("Title required");
      return;
    }
    updateMut.mutate({ title: title.trim(), description: description.trim() || undefined });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Back to plans
      </Button>

      <Card className="relative overflow-hidden shadow-card">
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ background: `linear-gradient(90deg, hsl(${hue} 84% 60%), hsl(${(hue + 40) % 360} 91% 65%))` }}
        />
        <CardHeader className="pb-2">
          <div className="flex flex-col-reverse items-start gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              {editing ? (
                <div className="space-y-2">
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-lg font-semibold" />
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveEdits} className="gap-1">
                      <Check className="h-4 w-4" /> Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="gap-1">
                      <X className="h-4 w-4" /> Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {plan.category && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {plan.category}
                      </span>
                    )}
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", paceStyles[prog.pace])}>
                      {paceLabel[prog.pace]}
                    </span>
                  </div>
                  <h1 className="text-2xl font-semibold leading-tight">{plan.title}</h1>
                  {plan.description && (
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                  )}
                </>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Started {format(new Date(plan.startDate + "T00:00:00"), "MMM d, yyyy")}
                </div>
                <div className="flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5" />
                  Target {format(new Date(plan.targetEndDate + "T00:00:00"), "MMM d, yyyy")}
                  {" · "}
                  {daysLeft >= 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days overdue`}
                </div>
                <div>Day {prog.expectedDay} of {prog.durationDays}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ProgressRing
                value={prog.percent}
                size={96}
                stroke={9}
                sublabel={`${prog.completed}/${prog.total}`}
              />
              {!editing && (
                <div className="flex flex-col gap-1.5">
                  <Button variant="outline" size="icon" onClick={startEdit} aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="icon" aria-label="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this plan?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes the plan and all its subtasks. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMut.mutate()}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent />
      </Card>

      <SubtaskList planId={plan.id} />
    </div>
  );
}
