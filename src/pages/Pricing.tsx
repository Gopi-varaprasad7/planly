import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRICING, formatINR, type Tier } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import { useSubscription } from "@/hooks/use-subscription";
import { toast } from "sonner";

export default function Pricing() {
  const navigate = useNavigate();
  const { tier: currentTier } = useSubscription();
  const [busy, setBusy] = useState<Tier | null>(null);

  useEffect(() => {
    document.title = "Pricing — Roadmapr";
  }, []);

  const handleSelect = async (tier: Tier) => {
    if (tier === "free") {
      navigate("/app");
      return;
    }
    setBusy(tier);
    setTimeout(() => {
      setBusy(null);
      toast.info("Demo mode — payments are disabled.");
    }, 400);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 py-6">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3 text-primary" /> Plans & pricing
        </div>
        <h1 className="text-3xl font-semibold sm:text-4xl">Choose your plan</h1>
        <p className="mt-2 text-muted-foreground">Cancel anytime. Pay monthly via Razorpay.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {PRICING.map((p) => {
          const isCurrent = currentTier === p.id;
          return (
            <div
              key={p.id}
              className={cn(
                "relative rounded-2xl border bg-card p-6 shadow-card transition",
                p.highlight && "border-primary shadow-elegant",
              )}
            >
              {p.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full gradient-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </div>
              )}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold">
                  {p.price === 0 ? "Free" : formatINR(p.price)}
                </span>
                {p.price > 0 && <span className="text-sm text-muted-foreground">/month</span>}
              </div>
              <Button
                onClick={() => handleSelect(p.id)}
                disabled={busy !== null || isCurrent}
                className="mt-6 w-full gap-2"
                variant={p.highlight ? "default" : "outline"}
              >
                {busy === p.id && <Loader2 className="h-4 w-4 animate-spin" />}
                {isCurrent ? "Current plan" : p.cta}
              </Button>
              <ul className="mt-6 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Test mode — no real charges. Use Razorpay test card 4111 1111 1111 1111.
      </p>
    </div>
  );
}
