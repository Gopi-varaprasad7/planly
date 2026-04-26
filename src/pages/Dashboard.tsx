import { DailyChecklist } from "@/components/DailyChecklist";
import { RecentProblems } from "@/components/RecentProblems";
import { StatsKpis } from "@/components/StatsCharts";

export default function Dashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      <StatsKpis />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DailyChecklist />
        </div>
        <div>
          <RecentProblems />
        </div>
      </div>
    </div>
  );
}
