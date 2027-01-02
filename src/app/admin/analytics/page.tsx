import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { hasMinRole } from "@/lib/rbac";
import { getAdminAnalytics } from "@/lib/analytics";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { AnalyticsDashboard } from "@/components/admin/analytics-dashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analytics — Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnalyticsPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }
  if (!hasMinRole(session.profile.role, "admin")) {
    redirect("/portal/tech");
  }

  const snapshot = await getAdminAnalytics();

  return (
    <RequireStaffLayout>
      <AnalyticsDashboard data={snapshot} />
    </RequireStaffLayout>
  );
}
