import type { Metadata } from "next";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { SubscribersManager } from "@/components/admin/subscribers-manager";
import type { Subscriber } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Subscribers",
};

export default async function AdminSubscribersPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("subscribers")
    .select("*")
    .order("subscribed_at", { ascending: false });

  return (
    <RequireStaffLayout>
      <SubscribersManager
        initialSubscribers={(data ?? []) as Subscriber[]}
        userRole={session.profile.role}
      />
    </RequireStaffLayout>
  );
}
