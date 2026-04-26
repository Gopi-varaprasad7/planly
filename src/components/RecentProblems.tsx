import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { ConfidenceStars } from "@/components/ConfidenceSelector";
import { problemsRepo } from "@/lib/storage";
import { useTrackerStore } from "@/hooks/use-tracker-store";
import { Link } from "react-router-dom";
import { ArrowRight, Code2 } from "lucide-react";

export function RecentProblems() {
  const recent = useTrackerStore(() => problemsRepo.list().slice(0, 5));

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Code2 className="h-4 w-4" /> Recent DSA
        </CardTitle>
        <Link
          to="/dsa"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent>
        {recent.length === 0 ? (
          <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            No problems logged yet.
          </div>
        ) : (
          <ul className="space-y-2">
            {recent.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(p.solvedAt).toLocaleDateString()}
                  </div>
                </div>
                <DifficultyBadge value={p.difficulty} />
                <ConfidenceStars value={p.confidence} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
