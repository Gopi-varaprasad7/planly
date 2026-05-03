import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Target, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { plansRepo, planProgress, subtasksRepo, todayISO, daysBetween } from "@/lib/storage";
import { ProgressRing } from "@/components/ProgressRing";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/types";

const paceStyles: Record<string, string> = {
  ahead: "text-success",
  "on-track": "text-primary",
  behind: "text-destructive",
  "not-started": "text-muted-foreground",
};

const paceLabel: Record<string, string> = {
  ahead: "Ahead of schedule",
  "on-track": "On track",
  behind: "Behind schedule",
  "not-started": "Not started",
};

function PlanCard({ plan }: { plan: Plan }) {
  const { data: subs = [] } = useQuery({
    queryKey: ["subtasks", plan.id],
    queryFn: () => subtasksRepo.forPlan(plan.id),
  });
  const prog = planProgress(plan, subs);
  const today = todayISO();
  const daysLeft = daysBetween(today, plan.targetEndDate);
  const hue = plan.hue ?? 239;

  return (
    <Card className="group relative overflow-hidden shadow-card transition-all hover:shadow-elegant">
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, hsl(${hue} 84% 60%), hsl(${(hue + 40) % 360} 91% 65%))` }}
      />
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {plan.category && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {plan.category}
              </span>
            )}
            <span className={cn("text-[11px] font-medium", paceStyles[prog.pace])}>
              {paceLabel[prog.pace]}
            </span>
          </div>
          <CardTitle className="mt-1.5 truncate">{plan.title}</CardTitle>
          {plan.description && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{plan.description}</p>
          )}
        </div>
        <ProgressRing value={prog.percent} size={72} stroke={7} sublabel={`${prog.completed}/${prog.total}`} />
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Day {prog.expectedDay} of {prog.durationDays}
          </div>
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            {daysLeft >= 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days overdue`}
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link to={`/app/plans/${plan.id}`}>
              Open <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function PlansList() {
  const { data: plans, isLoading } = useQuery({
    queryKey: ["plans"],
    queryFn: () => plansRepo.list(),
  });

  if (isLoading) {
    return (
      <Card className="shadow-card">
        <CardContent className="grid place-items-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const active = (plans ?? []).filter((p) => p.status !== "archived");

  if (active.length === 0) {
    return (
      <Card className="shadow-card">
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No learning plans yet. Create one to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {active.map((p) => (
        <PlanCard key={p.id} plan={p} />
      ))}
    </div>
  );
}
