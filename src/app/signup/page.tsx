import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserSession } from "@/lib/auth";
import { getRoleHomePath } from "@/lib/rbac";
import { AuthForm } from "@/components/portal/auth-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account | IEEE Kerala Hub",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const session = await getCurrentUserSession();
  if (session) {
    redirect(getRoleHomePath(session.profile.role));
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background bg-ieee-grid px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <main id="main-content" className="w-full flex justify-center">
        <AuthForm mode="signup" nextPath={params.next ?? null} />
      </main>
    </div>
  );
}
