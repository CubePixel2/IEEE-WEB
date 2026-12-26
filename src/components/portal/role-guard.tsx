import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, ShieldAlert, Sparkles } from "lucide-react";
import { getPortalSession, type AuthUserContext } from "@/lib/auth";
import {
  getRoleHomePath,
  MEA_EXEMPTION_COLLEGE,
  ROLE_DEFINITIONS,
} from "@/lib/rbac";
import { PortalShell } from "@/components/portal/portal-shell";
import { ProfileSettings } from "@/components/portal/profile-settings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { UserRole } from "@/types/database";

interface RoleGuardProps {
  minRole: UserRole;
  nextPath: string;
  pageTitle?: string;
  children: React.ReactNode | ((session: AuthUserContext) => React.ReactNode);
}

export async function RoleGuard({ minRole, nextPath, pageTitle, children }: RoleGuardProps) {
  const result = await getPortalSession(minRole);

  if (!result.authenticated) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!result.session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background bg-ieee-grid p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle>Profile Setup Required</CardTitle>
            <CardDescription>{result.reason}</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/">Back to Hub</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Switch Account</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { session } = result;
  const currentDef = ROLE_DEFINITIONS[session.profile.role];

  // Role rank too low — non-staff users return cleanly to the main public site
  if (!result.allowed && !result.needsSubscription) {
    redirect(getRoleHomePath(session.profile.role));
  }

  // Role matches, but paid subscription required
  if (!result.allowed && result.needsSubscription) {
    const isExecom = session.profile.role === "ieee_execom";
    return (
      <PortalShell
        profile={session.profile}
        email={session.email}
        pageTitle={pageTitle ?? "Subscription Required"}
      >
        <div className="mx-auto max-w-3xl space-y-6 py-4">
          <Card className="border-amber-200/80 dark:border-amber-800/60 shadow-md">
            <CardHeader className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                    <CreditCard className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Subscription Required</CardTitle>
                    <CardDescription>{result.reason}</CardDescription>
                  </div>
                </div>
                <Badge variant="warning" className="capitalize shrink-0">
                  {session.profile.subscription_status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isExecom ? (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-sm text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200 flex items-start gap-3">
                  <Sparkles className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Admin Verification Required ({MEA_EXEMPTION_COLLEGE})
                    </p>
                    <p className="text-xs leading-relaxed opacity-90">
                      Only <strong>admin-verified</strong> IEEE Execom officers from{" "}
                      <strong>{MEA_EXEMPTION_COLLEGE}</strong> receive complimentary access. Contact
                      an administrator to verify your Execom membership, or activate a paid plan.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-muted/50 p-4 text-xs text-muted-foreground leading-relaxed">
                  The <strong className="text-foreground">{currentDef.label}</strong> portal
                  requires an active paid subscription approved by an Administrator. Ask your branch
                  coordinator or Hub Admin to mark your account subscription as{" "}
                  <strong className="text-foreground">active</strong>.
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline">
                  <Link href="/">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Hub
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/subscription">View Subscription Plans</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <ProfileSettings profile={session.profile} email={session.email} compact />
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell profile={session.profile} email={session.email} pageTitle={pageTitle}>
      {typeof children === "function" ? children(session) : children}
    </PortalShell>
  );
}
