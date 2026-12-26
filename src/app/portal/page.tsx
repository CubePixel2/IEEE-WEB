import { redirect } from "next/navigation";
import { getCurrentUserSession } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function PortalOverviewPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/");
  }

  // Non-staff users (below tech) stay on the main public site;
  // tech/admin/dev route straight to their dedicated workspace.
  redirect(getRoleHomePath(session.profile.role));
}
