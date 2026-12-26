import type { Metadata } from "next";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { SourcesManager } from "@/components/admin/sources-manager";
import type { Category, DataSource } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Data Sources",
};

export default async function AdminSourcesPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const [sourcesRes, categoriesRes] = await Promise.all([
    supabase
      .from("data_sources")
      .select("*, categories(id, name, slug, color)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
  ]);

  return (
    <RequireStaffLayout>
      <SourcesManager
        initialSources={(sourcesRes.data ?? []) as DataSource[]}
        categories={(categoriesRes.data ?? []) as Category[]}
        userRole={session.profile.role}
      />
    </RequireStaffLayout>
  );
}
