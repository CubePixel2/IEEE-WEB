import { redirect } from "next/navigation";
import { getAdminSession, getCurrentUserSession, type AuthStaffContext } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/rbac";
import { createClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/admin-shell";

interface RequireStaffLayoutProps {
  children: React.ReactNode | ((session: AuthStaffContext) => React.ReactNode);
}

/**
 * Strictly protects /admin routes: ONLY admin and dev roles may enter.
 * Normal users and tech are redirected to their authorized dashboard.
 * Unauthenticated visitors go to the single common /login page.
 */
export async function RequireStaffLayout({ children }: RequireStaffLayoutProps) {
  const session = await getAdminSession();

  if (!session) {
    const current = await getCurrentUserSession();
    if (current) {
      redirect(getRoleHomePath(current.profile.role));
    }
    redirect("/login?next=/admin");
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("verification_queue")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  return (
    <AdminShell
      user={{
        email: session.email,
        fullName: session.profile.full_name,
        role: session.profile.role,
      }}
      pendingCount={count ?? 0}
    >
      {typeof children === "function" ? children(session) : children}
    </AdminShell>
  );
}
