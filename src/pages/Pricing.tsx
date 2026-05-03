import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRICING, formatINR, type Tier } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

declare global {
  interface Window { Razorpay: any }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Pricing() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { tier: currentTier, refetch } = useSubscription();
  const [busy, setBusy] = useState<Tier | null>(null);

  useEffect(() => {
    document.title = "Pricing — Roadmapr";
  }, []);

  const handleSelect = async (tier: Tier) => {
    if (!session) {
      navigate("/auth");
      return;
    }
    if (tier === "free") {
      navigate("/app");
      return;
    }
    if (tier === currentTier) {
      navigate("/app/billing");
      return;
    }

    setBusy(tier);
    try {
      const ok = await loadRazorpay();
      if (!ok) throw new Error("Could not load Razorpay");

      const { data, error } = await supabase.functions.invoke("create-razorpay-order", {
        body: { tier },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        order_id: data.orderId,
        name: "Roadmapr",
        description: `${tier === "pro" ? "Pro" : "Premium"} plan — 1 month`,
        theme: { color: "#6366f1" },
        handler: async (resp: any) => {
          const { data: vData, error: vErr } = await supabase.functions.invoke(
            "verify-razorpay-payment",
            {
              body: {
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
                tier,
              },
            },
          );
          if (vErr || vData?.error) {
            toast.error(vData?.error ?? "Payment verification failed");
            return;
          }
          toast.success(`Welcome to ${tier === "pro" ? "Pro" : "Premium"}!`);
          await refetch();
          navigate("/app/billing");
        },
        modal: { ondismiss: () => setBusy(null) },
      });
      rzp.open();
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message ?? "Failed to start checkout");
    } finally {
      setBusy(null);
    }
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
