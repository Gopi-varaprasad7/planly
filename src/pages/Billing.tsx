import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Loader2, Crown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/use-subscription";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";

export default function Billing() {
  const { tier, subscription, limits, usage, refetch, loading } = useSubscription();
  const [busy, setBusy] = useState(false);

  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const handleCancel = async () => {
    if (!confirm("Cancel at end of current period? You'll keep access until then.")) return;
    setBusy(true);
    const { error, data } = await supabase.functions.invoke("cancel-subscription", { body: {} });
    setBusy(false);
    if (error || data?.error) {
      toast.error(data?.error ?? "Failed to cancel");
      return;
    }
    toast.success("Subscription will cancel at period end");
    refetch();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Billing & subscription</h1>
        <p className="text-sm text-muted-foreground">Manage your plan and view usage.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                Current plan
                <Badge variant={tier === "free" ? "secondary" : "default"} className="capitalize">
                  {tier === "premium" && <Crown className="mr-1 h-3 w-3" />}
                  {tier}
                </Badge>
              </CardTitle>
              <CardDescription>
                {subscription?.currentPeriodEnd
                  ? `Renews on ${format(new Date(subscription.currentPeriodEnd), "PPP")}`
                  : "No active paid subscription"}
              </CardDescription>
            </div>
            <Button asChild variant={tier === "free" ? "default" : "outline"} className="gap-1">
              <Link to="/pricing">
                {tier === "free" ? "Upgrade" : "Change plan"} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {subscription?.cancelAtPeriodEnd && (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-warning">
              Cancellation scheduled — you'll be moved to Free after{" "}
              {subscription.currentPeriodEnd && format(new Date(subscription.currentPeriodEnd), "PPP")}.
            </div>
          )}
          {tier !== "free" && !subscription?.cancelAtPeriodEnd && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              disabled={busy}
              className="text-muted-foreground"
            >
              {busy && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
              Cancel subscription
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage this month</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <UsageRow
            label="Active learning plans"
            used={usage.activePlans}
            limit={limits.maxActivePlans}
          />
          <UsageRow
            label="AI plans generated"
            used={usage.aiPlansThisMonth}
            limit={limits.maxAiPlansPerMonth}
          />
          <UsageRow
            label="Max plan duration"
            used={null}
            limit={limits.maxPlanDurationDays}
            unit="days"
          />
        </CardContent>
      </Card>
    </div>
  );
}

function UsageRow({
  label,
  used,
  limit,
  unit,
}: {
  label: string;
  used: number | null;
  limit: number;
  unit?: string;
}) {
  const isUnlimited = limit === -1;
  const limitText = isUnlimited ? "Unlimited" : `${limit}${unit ? ` ${unit}` : ""}`;
  const pct = isUnlimited || used === null || limit === 0 ? 0 : Math.min(100, (used / limit) * 100);
  const overLimit = !isUnlimited && used !== null && used >= limit;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className={overLimit ? "text-destructive font-medium" : ""}>
          {used !== null ? `${used} / ${limitText}` : limitText}
        </span>
      </div>
      {used !== null && !isUnlimited && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full ${overLimit ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
