import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, CheckCircle2, Flame, Target, TrendingUp } from "lucide-react";
import { problemsRepo } from "@/lib/storage";
import { useTrackerStore } from "@/hooks/use-tracker-store";
import { cn } from "@/lib/utils";
import type { Difficulty, DsaProblem } from "@/lib/types";

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  Easy: "hsl(var(--difficulty-easy))",
  Medium: "hsl(var(--difficulty-medium))",
  Hard: "hsl(var(--difficulty-hard))",
};

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

function computeStreak(problems: DsaProblem[]) {
  const days = new Set(problems.map((p) => p.solvedAt.slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  // If today not solved, start counting from yesterday
  if (!days.has(isoDay(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(isoDay(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function KpiCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

export function StatsKpis() {
  const stats = useTrackerStore(() => {
    const problems = problemsRepo.list();
    const now = Date.now();
    const weekAgo = now - 7 * 86400000;
    const thisWeek = problems.filter((p) => new Date(p.solvedAt).getTime() >= weekAgo).length;
    const avgConfidence =
      problems.length === 0
        ? 0
        : problems.reduce((s, p) => s + p.confidence, 0) / problems.length;
    return {
      total: problems.length,
      thisWeek,
      streak: computeStreak(problems),
      avgConfidence: avgConfidence.toFixed(1),
    };
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard label="Total problems" value={stats.total} icon={CheckCircle2} />
      <KpiCard label="This week" value={stats.thisWeek} icon={TrendingUp} hint="Last 7 days" />
      <KpiCard label="Current streak" value={`${stats.streak}d`} icon={Flame} />
      <KpiCard label="Avg confidence" value={stats.avgConfidence} icon={Target} hint="Out of 5" />
    </div>
  );
}

export function TopicChart() {
  const data = useTrackerStore(() => {
    const problems = problemsRepo.list();
    const counts = new Map<string, number>();
    problems.forEach((p) => p.topics.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return Array.from(counts.entries())
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  });

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-lg">Problems by topic</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        {data.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
              <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis
                dataKey="topic"
                type="category"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                width={90}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function DifficultyChart() {
  const data = useTrackerStore(() => {
    const problems = problemsRepo.list();
    const map: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    problems.forEach((p) => (map[p.difficulty] += 1));
    return (Object.keys(map) as Difficulty[]).map((k) => ({
      name: k,
      value: map[k],
    }));
  });

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-lg">Difficulty mix</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        {total === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {data.map((d) => (
                  <Cell key={d.name} fill={DIFFICULTY_COLORS[d.name as Difficulty]} stroke="none" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
        <div className="mt-2 flex justify-center gap-4 text-xs">
          {data.map((d) => (
            <div key={d.name} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: DIFFICULTY_COLORS[d.name as Difficulty] }}
              />
              <span className="text-muted-foreground">
                {d.name} · {d.value}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ConfidenceTrendChart() {
  const data = useTrackerStore(() => {
    const problems = problemsRepo.list();
    if (problems.length === 0) return [];
    // Group by ISO week
    const buckets = new Map<string, { sum: number; n: number; date: Date }>();
    problems.forEach((p) => {
      const d = new Date(p.solvedAt);
      const monday = new Date(d);
      const day = monday.getDay() || 7;
      monday.setDate(monday.getDate() - (day - 1));
      monday.setHours(0, 0, 0, 0);
      const key = monday.toISOString().slice(0, 10);
      const existing = buckets.get(key) ?? { sum: 0, n: 0, date: monday };
      existing.sum += p.confidence;
      existing.n += 1;
      buckets.set(key, existing);
    });
    return Array.from(buckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({
        week: v.date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        avg: +(v.sum / v.n).toFixed(2),
      }));
  });

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-lg">Confidence trend</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        {data.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: 0, right: 16, top: 8 }}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis domain={[1, 5]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="avg"
                stroke="hsl(var(--primary))"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "hsl(var(--primary))" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function ActivityHeatmap() {
  const { cells, max } = useTrackerStore(() => {
    const problems = problemsRepo.list();
    const counts = new Map<string, number>();
    problems.forEach((p) => {
      const k = p.solvedAt.slice(0, 10);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });
    const cells: { date: string; count: number; dow: number }[] = [];
    const start = new Date();
    start.setDate(start.getDate() - 7 * 17); // ~17 weeks
    // Align to Monday
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - (day - 1));
    const cursor = new Date(start);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    while (cursor <= today) {
      const iso = isoDay(cursor);
      cells.push({
        date: iso,
        count: counts.get(iso) ?? 0,
        dow: (cursor.getDay() + 6) % 7,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    const max = Math.max(1, ...cells.map((c) => c.count));
    return { cells, max };
  });

  // Group into weeks (columns)
  const weeks: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const intensity = (c: number) => {
    if (c === 0) return "bg-muted";
    const ratio = c / max;
    if (ratio < 0.34) return "bg-primary/30";
    if (ratio < 0.67) return "bg-primary/60";
    return "bg-primary";
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="h-4 w-4" /> Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="flex gap-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1">
                {Array.from({ length: 7 }).map((_, di) => {
                  const cell = week.find((c) => c.dow === di);
                  if (!cell) return <div key={di} className="h-3 w-3" />;
                  return (
                    <div
                      key={di}
                      title={`${cell.date} · ${cell.count} problem${cell.count === 1 ? "" : "s"}`}
                      className={cn("h-3 w-3 rounded-sm transition-colors", intensity(cell.count))}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-sm bg-muted" />
          <span className="h-2.5 w-2.5 rounded-sm bg-primary/30" />
          <span className="h-2.5 w-2.5 rounded-sm bg-primary/60" />
          <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyChart() {
  return (
    <div className="grid h-full place-items-center text-sm text-muted-foreground">
      No data yet — log a problem to see stats.
    </div>
  );
}
