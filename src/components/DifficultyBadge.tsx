import { cn } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

const styles: Record<Difficulty, string> = {
  Easy: "bg-difficulty-easy/15 text-difficulty-easy border-difficulty-easy/30",
  Medium: "bg-difficulty-medium/15 text-difficulty-medium border-difficulty-medium/30",
  Hard: "bg-difficulty-hard/15 text-difficulty-hard border-difficulty-hard/30",
};

export function DifficultyBadge({ value }: { value: Difficulty }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        styles[value],
      )}
    >
      {value}
    </span>
  );
}
