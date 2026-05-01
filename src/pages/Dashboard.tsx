import { DailyChecklist } from "@/components/DailyChecklist";
import { PlansList } from "@/components/PlansList";
import { CreatePlanDialog } from "@/components/CreatePlanDialog";

export default function Dashboard() {
  return (
    <div className="space-y-8 animate-fade-in">
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Learning Plans</h2>
            <p className="text-sm text-muted-foreground">
              Create a plan, follow day-by-day subtasks, tick them off as you finish.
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
