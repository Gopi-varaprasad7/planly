import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { DEFAULT_TOPICS } from "@/lib/types";

interface TopicPickerProps {
  value: string[];
  onChange: (next: string[]) => void;
}

export function TopicPicker({ value, onChange }: TopicPickerProps) {
  const [custom, setCustom] = useState("");
  const toggle = (t: string) => {
    onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  };
  const addCustom = () => {
    const v = custom.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setCustom("");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {value.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary"
          >
            {t}
            <button
              type="button"
              onClick={() => toggle(t)}
              className="rounded-full hover:bg-primary/20"
              aria-label={`Remove ${t}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs">
              <Plus className="h-3 w-3" />
              Topic
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3">
            <div className="mb-3 flex gap-2">
              <Input
                placeholder="Custom topic"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustom();
                  }
                }}
                className="h-8"
              />
              <Button type="button" size="sm" onClick={addCustom}>
                Add
              </Button>
            </div>
            <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto">
              {DEFAULT_TOPICS.map((t) => {
                const active = value.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggle(t)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                      active
                        ? "border-primary/40 bg-primary/15 text-primary"
                        : "border-border bg-muted text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {t}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

export function TopicChips({ topics }: { topics: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {topics.map((t) => (
        <span
          key={t}
          className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
        >
          {t}
        </span>
      ))}
    </div>
  );
}
