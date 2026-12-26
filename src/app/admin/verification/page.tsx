import type { Metadata } from "next";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { VerificationQueueManager } from "@/components/admin/verification-queue-manager";
import type { Category, VerificationQueueItem } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verification Queue",
};

export default async function AdminVerificationPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const [queueRes, categoriesRes] = await Promise.all([
    supabase
      .from("verification_queue")
      .select("*, categories(id, name, slug, color)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
  ]);

  return (
    <RequireStaffLayout>
      <VerificationQueueManager
        initialItems={(queueRes.data ?? []) as VerificationQueueItem[]}
        categories={(categoriesRes.data ?? []) as Category[]}
      />
    </RequireStaffLayout>
  );
}
