import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { TIER_LIMITS, type Tier } from "@/lib/tiers";

export interface SubscriptionInfo {
  tier: Tier;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  razorpaySubscriptionId: string | null;
}

export function useSubscription() {
  const { user } = useAuth();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["subscription", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<SubscriptionInfo> => {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      const tier = (data?.tier as Tier) ?? "free";
      const isActive =
        data?.status === "active" &&
        (!data?.current_period_end || new Date(data.current_period_end) > new Date());
      return {
        tier: isActive ? tier : "free",
        status: data?.status ?? "active",
        currentPeriodEnd: data?.current_period_end ?? null,
        cancelAtPeriodEnd: data?.cancel_at_period_end ?? false,
        razorpaySubscriptionId: data?.razorpay_subscription_id ?? null,
      };
    },
  });

  // Monthly AI plan generation count
  const { data: aiCount = 0 } = useQuery({
    queryKey: ["ai-generations-count", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const { count } = await supabase
        .from("ai_generations")
        .select("*", { count: "exact", head: true })
        .gte("created_at", start.toISOString());
      return count ?? 0;
    },
  });

  // Active plan count
  const { data: activePlanCount = 0 } = useQuery({
    queryKey: ["active-plan-count", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count } = await supabase
        .from("plans")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");
      return count ?? 0;
    },
  });

  const tier = data?.tier ?? "free";
  const limits = TIER_LIMITS[tier];

  return {
    loading: isLoading,
    subscription: data,
    tier,
    limits,
    usage: {
      aiPlansThisMonth: aiCount,
      activePlans: activePlanCount,
    },
    canCreatePlan:
      limits.maxActivePlans === -1 || activePlanCount < limits.maxActivePlans,
    canGenerateAi:
      limits.maxAiPlansPerMonth === -1 || aiCount < limits.maxAiPlansPerMonth,
    canUseDuration: (days: number) =>
      limits.maxPlanDurationDays === -1 || days <= limits.maxPlanDurationDays,
    refetch,
  };
}
