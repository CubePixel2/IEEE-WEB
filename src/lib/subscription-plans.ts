export interface SubscriptionPlan {
  id: "monthly" | "semester" | "annual";
  name: string;
  priceInr: number;
  intervalLabel: string;
  durationDays: number;
  badge?: string;
  popular?: boolean;
  description: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "monthly",
    name: "Monthly Pass",
    priceInr: 99,
    intervalLabel: "per month",
    durationDays: 30,
    description: "Flexible access to every opportunity, scholarship, event & job listing.",
    features: [
      "Unlock full details & official application links",
      "Full eligibility, dates & step-by-step guides",
      "Instant access across all 5 categories",
      "Member Hub portal access",
    ],
  },
  {
    id: "semester",
    name: "Semester Pass",
    priceInr: 399,
    intervalLabel: "for 6 months",
    durationDays: 180,
    badge: "Most Popular",
    popular: true,
    description: "Best value for an entire engineering semester of verified Kerala opportunities.",
    features: [
      "Everything in Monthly Pass",
      "Save 33% compared to monthly billing",
      "Priority closing-soon scholarship alerts",
      "Member Hub + full Execom unlock (if eligible)",
    ],
  },
  {
    id: "annual",
    name: "Annual Student Pass",
    priceInr: 699,
    intervalLabel: "for 12 months",
    durationDays: 365,
    badge: "Best Value",
    description: "Year-round unrestricted access to every verified Kerala IEEE & tech opportunity.",
    features: [
      "Everything in Semester Pass",
      "Save 41% across the full academic year",
      "Unrestricted full-content & link access",
      "Priority support for campus chapter members",
    ],
  },
];

export function getPlanById(planId: string): SubscriptionPlan | undefined {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId);
}
