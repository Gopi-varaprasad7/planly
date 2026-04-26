import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfidenceSelectorProps {
  value: 1 | 2 | 3 | 4 | 5;
  onChange: (v: 1 | 2 | 3 | 4 | 5) => void;
}

export function ConfidenceSelector({ value, onChange }: ConfidenceSelectorProps) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n as 1 | 2 | 3 | 4 | 5)}
          className="rounded p-1 transition-transform hover:scale-110"
          aria-label={`Confidence ${n}`}
        >
          <Star
            className={cn(
              "h-5 w-5 transition-colors",
              n <= value ? "fill-primary text-primary" : "text-muted-foreground",
            )}
          />
        </button>
      ))}
    </div>
  );
}

export function ConfidenceStars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "h-3.5 w-3.5",
            n <= value ? "fill-primary text-primary" : "text-muted-foreground/40",
          )}
        />
      ))}
    </div>
  );
}
