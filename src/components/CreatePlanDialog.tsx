import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { CalendarIcon, Loader2, Sparkles, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { plansRepo, subtasksRepo, addDaysISO } from "@/lib/storage";
import { PLAN_CATEGORIES } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSubscription } from "@/hooks/use-subscription";
import { useNavigate as useNav } from "react-router-dom";

interface CreatePlanDialogProps {
  trigger?: React.ReactNode;
}

export function CreatePlanDialog({ trigger }: CreatePlanDialogProps) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("System Design");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState<number>(90);
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [useAI, setUseAI] = useState(true);
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setTitle("");
    setCategory("System Design");
    setDescription("");
    setDuration(90);
    setStartDate(new Date());
    setLevel("beginner");
    setUseAI(true);
  };

  const { tier, limits, canCreatePlan, canGenerateAi, canUseDuration } = useSubscription();

  const handleCreate = async () => {
    if (!title.trim()) {
      toast.error("Please enter a plan title");
      return;
    }
    if (duration < 1 || duration > 365) {
      toast.error("Duration must be between 1 and 365 days");
      return;
    }
    if (!canCreatePlan) {
      toast.error(`${tier === "free" ? "Free" : tier} plan limit reached. Upgrade for unlimited plans.`);
      navigate("/pricing");
      return;
    }
    if (!canUseDuration(duration)) {
      toast.error(`Free plan supports up to ${limits.maxPlanDurationDays}-day plans. Upgrade for longer.`);
      navigate("/pricing");
      return;
    }
    if (useAI && !canGenerateAi) {
      toast.error("Monthly AI generation limit reached. Upgrade for unlimited.");
      navigate("/pricing");
      return;
    }

    setLoading(true);
    try {
      const startISO = format(startDate, "yyyy-MM-dd");
      const endISO = addDaysISO(startISO, duration - 1);

      const plan = await plansRepo.add({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        startDate: startISO,
        targetEndDate: endISO,
      });

      if (useAI) {
        const { data, error } = await supabase.functions.invoke("generate-plan", {
          body: {
            topic: title.trim() + (description ? ` — ${description}` : ""),
            durationDays: duration,
            level,
          },
        });

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        const subs = (data?.subtasks ?? []) as { day: number; title: string; details?: string }[];
        if (subs.length > 0) {
          await subtasksRepo.addMany(
            subs.map((s) => ({
              planId: plan.id,
              day: s.day,
              title: s.title,
              details: s.details,
            })),
          );
          // Log AI generation for quota tracking
          const { data: u } = await supabase.auth.getUser();
          if (u.user) {
            await supabase.from("ai_generations").insert({
              user_id: u.user.id,
              plan_id: plan.id,
              kind: "plan",
            });
          }
          toast.success(`Plan created with ${subs.length} day-by-day tasks`);
        } else {
          toast.warning("Plan created, but AI returned no tasks. Add them manually.");
        }
      } else {
        toast.success("Plan created. Add subtasks day by day.");
      }

      qc.invalidateQueries({ queryKey: ["plans"] });
      qc.invalidateQueries({ queryKey: ["subtasks", plan.id] });
      qc.invalidateQueries({ queryKey: ["active-plan-count"] });
      qc.invalidateQueries({ queryKey: ["ai-generations-count"] });
      setOpen(false);
      reset();
      navigate(`/app/plans/${plan.id}`);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message ?? "Failed to create plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Plan
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a learning plan</DialogTitle>
          <DialogDescription>
            Define a topic, duration, and target date. Optionally let AI draft the day-by-day curriculum.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Plan title</Label>
            <Input
              id="title"
              placeholder="e.g., System Design Mastery"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLAN_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duration">Duration (days)</Label>
              <Input
                id="duration"
                type="number"
                min={1}
                max={365}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start font-normal", !startDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => d && setStartDate(d)}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label>Target end date</Label>
              <div className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm text-muted-foreground">
                {format(new Date(addDaysISO(format(startDate, "yyyy-MM-dd"), duration - 1) + "T00:00:00"), "PPP")}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="desc">Description / focus (optional)</Label>
            <Textarea
              id="desc"
              placeholder="What do you want to achieve? Specific topics to cover?"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="rounded-lg border bg-muted/30 p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                checked={useAI}
                onChange={(e) => setUseAI(e.target.checked)}
              />
              <div className="flex-1">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Auto-generate day-by-day tasks with AI
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Creates {duration} subtasks tailored to your topic. You can edit any of them after.
                </p>
                {useAI && (
                  <div className="mt-2.5 space-y-1.5">
                    <Label className="text-xs">Your level</Label>
                    <Select value={level} onValueChange={(v: any) => setLevel(v)}>
                      <SelectTrigger className="h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={loading} className="gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {useAI ? "Generate plan" : "Create plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
