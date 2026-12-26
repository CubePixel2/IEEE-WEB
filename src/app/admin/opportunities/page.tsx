import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/auth";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { OpportunitiesManager } from "@/components/admin/opportunities-manager";
import { Skeleton } from "@/components/ui/input";
import type { Category, Opportunity } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Opportunities",
};

export default async function AdminOpportunitiesPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const [opportunitiesRes, categoriesRes] = await Promise.all([
    supabase
      .from("opportunities")
      .select("*, categories(id, name, slug, color, icon)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
  ]);

  return (
    <RequireStaffLayout>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <OpportunitiesManager
          initialOpportunities={(opportunitiesRes.data ?? []) as Opportunity[]}
          categories={(categoriesRes.data ?? []) as Category[]}
          userRole={session.profile.role}
        />
      </Suspense>
    </RequireStaffLayout>
  );
}
