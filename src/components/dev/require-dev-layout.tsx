import { redirect } from "next/navigation";
import { getCurrentUserSession, getDevSession, type AuthUserContext } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/rbac";
import { DevShell } from "@/components/dev/dev-shell";

interface RequireDevLayoutProps {
  children: React.ReactNode | ((session: AuthUserContext) => React.ReactNode);
}

/**
 * Strictly protects /dev routes: ONLY users with role === "dev" may enter.
 * Everyone else is redirected back to their own authorized dashboard or /login.
 */
export async function RequireDevLayout({ children }: RequireDevLayoutProps) {
  const devSession = await getDevSession();

  if (!devSession) {
    const current = await getCurrentUserSession();
    if (current) {
      redirect(getRoleHomePath(current.profile.role));
    }
    redirect("/login?next=/dev");
  }

  return (
    <DevShell
      user={{
        email: devSession.email,
        fullName: devSession.profile.full_name,
      }}
    >
      {typeof children === "function" ? children(devSession) : children}
    </DevShell>
  );
}
