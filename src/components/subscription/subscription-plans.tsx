"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  CheckCircle2,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SUBSCRIPTION_PLANS, type SubscriptionPlan } from "@/lib/subscription-plans";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface SubscriptionPlansProps {
  authenticated: boolean;
  hasActiveAccess: boolean;
  isFreeAccess: boolean;
  isMeaExempt: boolean;
  nextPath?: string | null;
}

function getSafeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/opportunities";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/opportunities";
}

export function SubscriptionPlans({
  authenticated,
  hasActiveAccess,
  isFreeAccess,
  isMeaExempt,
  nextPath,
}: SubscriptionPlansProps) {
  const router = useRouter();
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null);
  const safeNext = getSafeNextPath(nextPath);

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!authenticated) {
      router.push(`/login?next=${encodeURIComponent(`/subscription?next=${encodeURIComponent(safeNext)}`)}`);
      return;
    }

    setLoadingPlan(plan.id);
    try {
      const res = await fetch("/api/subscription/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not activate subscription.");
      }

      toast.success(data?.message || `${plan.name} activated! Content unlocked.`);
      router.refresh();
      // Unlock and return user immediately to the content they wanted to read
      router.push(safeNext);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Subscription activation failed.");
    } finally {
      setLoadingPlan(null);
    }
  };

  if (isFreeAccess) {
    return (
      <Card className="border-emerald-300/60 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/30">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {isMeaExempt
                  ? "Your account has active complimentary access"
                  : "You already have active full access!"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                No paid subscription is needed for your role. Every opportunity, full description,
                and official application link is unlocked.
              </p>
            </div>
          </div>
          <Button asChild className="shrink-0">
            <Link href={safeNext}>
              Continue reading
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {SUBSCRIPTION_PLANS.map((plan, idx) => {
        const isBusy = loadingPlan === plan.id;
        return (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.06 }}
            className="flex"
          >
            <Card
              className={cn(
                "relative flex w-full flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-lg",
                plan.popular
                  ? "border-primary shadow-md ring-1 ring-primary/25"
                  : "border-border"
              )}
            >
              {plan.badge && (
                <div className="absolute -top-3 right-5">
                  <Badge
                    variant={plan.popular ? "default" : "secondary"}
                    className="shadow-xs px-3 py-0.5 text-[11px] font-semibold"
                  >
                    {plan.popular ? (
                      <Crown className="h-3 w-3" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    {plan.badge}
                  </Badge>
                </div>
              )}

              <CardHeader className="pb-4">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription className="min-h-[40px]">{plan.description}</CardDescription>
                <div className="pt-3 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold tracking-tight text-foreground">
                    ₹{plan.priceInr}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {plan.intervalLabel}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="flex-1 space-y-2.5">
                {plan.features.map((feat) => (
                  <div key={feat} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{feat}</span>
                  </div>
                ))}
              </CardContent>

              <CardFooter className="flex-col gap-2.5 pt-4">
                <Button
                  type="button"
                  size="lg"
                  variant={plan.popular ? "default" : "outline"}
                  className="w-full"
                  disabled={loadingPlan !== null}
                  onClick={() => void handleSubscribe(plan)}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Activating…
                    </>
                  ) : !authenticated ? (
                    <>
                      <Lock className="h-4 w-4" />
                      Sign in &amp; Subscribe
                    </>
                  ) : hasActiveAccess ? (
                    <>
                      Extend with {plan.name}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Subscribe Now
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <ShieldCheck className="h-3 w-3 text-primary" />
                  Unlocks content immediately upon activation
                </p>
              </CardFooter>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
