import { Link } from "react-router-dom";
import { DailyChecklist } from "@/components/DailyChecklist";
import { PlansList } from "@/components/PlansList";
import { CreatePlanDialog } from "@/components/CreatePlanDialog";
import { useSubscription } from "@/hooks/use-subscription";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export default function Dashboard() {
  const { tier, limits, usage, canCreatePlan, canGenerateAi } = useSubscription();
  const showUpgrade =
    tier === "free" && (!canCreatePlan || !canGenerateAi);

  return (
    <div className="space-y-8 animate-fade-in">
      {showUpgrade && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg gradient-primary">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">You've hit your Free plan limit</p>
              <p className="text-xs text-muted-foreground">
                Upgrade to Pro for unlimited plans, AI generation, and longer roadmaps.
              </p>
            </div>
          </div>
          <Button asChild size="sm">
            <Link to="/app/pricing">Upgrade</Link>
          </Button>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Learning Plans</h2>
            <p className="text-sm text-muted-foreground">
              {tier === "free"
                ? `Free plan: ${usage.activePlans}/${limits.maxActivePlans} active · ${usage.aiPlansThisMonth}/${limits.maxAiPlansPerMonth} AI plans this month`
                : "Create a plan, follow day-by-day subtasks, tick them off as you finish."}
            </p>
          </div>
          <CreatePlanDialog />
        </div>
        <PlansList />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Daily Habits</h2>
          <p className="text-sm text-muted-foreground">
            Recurring tasks that reset every day, plus quick to-dos for today.
          </p>
        </div>
        <DailyChecklist />
      </section>
    </div>
  );
}
