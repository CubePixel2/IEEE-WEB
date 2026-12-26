import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { UsersManager } from "@/components/admin/users-manager";
import type { UserProfile } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Users & Roles",
};

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select(
      "id, email, full_name, role, college, subscription_status, subscription_expires_at, ieee_member_id, execom_position, execom_verified, role_reviewed, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  return (
    <RequireStaffLayout>
      <UsersManager
        initialUsers={(data ?? []) as UserProfile[]}
        actorRole={session.profile.role}
        actorId={session.userId}
      />
    </RequireStaffLayout>
  );
}
