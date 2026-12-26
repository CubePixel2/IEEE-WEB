import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/rbac";
import { AuthForm } from "@/components/portal/auth-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In | IEEE Kerala Hub",
  description: "Sign in to your IEEE Kerala Hub account.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const session = await getCurrentUserSession();

  // If already signed in with a valid profile and no explicit error banner, route by role
  if (session && !error) {
    redirect(getRoleHomePath(session.profile.role));
  }

  let signedInEmail: string | null = session?.email ?? null;
  if (!signedInEmail) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedInEmail = user?.email ?? null;
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-ieee-grid px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/55 via-background/80 to-background"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#00629B]/10 blur-3xl dark:bg-sky-500/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10"
      />

      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <main id="main-content" className="relative z-10 flex w-full justify-center">
        <AuthForm
          mode="login"
          nextPath={next}
          initialError={error}
          signedInEmail={signedInEmail}
        />
      </main>
    </div>
  );
}
