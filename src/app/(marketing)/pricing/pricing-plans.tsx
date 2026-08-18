"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  PLANS,
  annualSavingsPercent,
  annualTotal,
  formatUSD,
  priceFor,
  type BillingCycle,
  type Plan,
} from "@/lib/plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { startCheckoutAction } from "./actions";

const MAX_SAVINGS = Math.max(...PLANS.map(annualSavingsPercent));

export function PricingPlans({
  initialCycle = "monthly",
}: {
  /** Preselect the billing cycle — e.g. resuming a `?interval=annual` intent. */
  initialCycle?: BillingCycle;
}) {
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);

  return (
    <div className="flex flex-col items-center">
      <BillingToggle cycle={cycle} onChange={setCycle} />
      <div className="mt-12 grid w-full items-start gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} cycle={cycle} />
        ))}
      </div>
    </div>
  );
}

function BillingToggle({
  cycle,
  onChange,
}: {
  cycle: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Billing cycle"
      className="inline-flex items-center gap-1 rounded-full border bg-muted p-1"
    >
      {(["monthly", "annual"] as const).map((value) => {
        const active = cycle === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {value}
            {value === "annual" && MAX_SAVINGS > 0 ? (
              <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                Save {MAX_SAVINGS}%
              </Badge>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function PlanCard({ plan, cycle }: { plan: Plan; cycle: BillingCycle }) {
  const price = priceFor(plan, cycle);
  const highlighted = plan.highlighted;

  let subline: string;
  if (!plan.checkout) subline = "No credit card required";
  else if (cycle === "annual")
    subline = `Billed ${formatUSD(annualTotal(plan))} per year`;
  else subline = "Billed monthly";

  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-2xl border bg-card p-6 shadow-sm sm:p-8",
        highlighted && "border-primary/50 shadow-lg ring-1 ring-primary/30",
      )}
    >
      {plan.badge ? (
        <Badge className="absolute -top-3 right-6 shadow-sm">{plan.badge}</Badge>
      ) : null}

      <div>
        <h3 className="font-display text-xl font-semibold tracking-tight">
          {plan.name}
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground text-pretty">
          {plan.description}
        </p>
      </div>

      <div className="mt-6 flex items-baseline gap-1">
        <span className="font-display text-4xl font-semibold tracking-tight">
          {formatUSD(price)}
        </span>
        <span className="text-sm text-muted-foreground">
          {plan.checkout ? "/mo" : ""}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{subline}</p>

      <form action={startCheckoutAction} className="mt-6">
        <input type="hidden" name="plan" value={plan.id} />
        <input type="hidden" name="interval" value={cycle} />
        <Button
          type="submit"
          size="lg"
          variant={highlighted ? "default" : "outline"}
          className="w-full"
        >
          {plan.cta}
        </Button>
      </form>

      <ul className="mt-8 space-y-3 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <Check
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="text-pretty">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
