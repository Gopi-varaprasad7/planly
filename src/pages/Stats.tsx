import {
  ActivityHeatmap,
  ConfidenceTrendChart,
  DifficultyChart,
  StatsKpis,
  TopicChart,
} from "@/components/StatsCharts";

export default function Stats() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-semibold">Stats</h2>
        <p className="text-sm text-muted-foreground">Your progress at a glance.</p>
      </div>
      <StatsKpis />
      <ActivityHeatmap />
      <div className="grid gap-6 lg:grid-cols-2">
        <TopicChart />
        <DifficultyChart />
      </div>
      <ConfidenceTrendChart />
    </div>
  );
}
