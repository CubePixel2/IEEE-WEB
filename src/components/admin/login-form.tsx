"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, AlertCircle, Loader2, Lock, Mail, Zap, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getRoleHomePath, hasMinRole, isValidRole } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface LoginFormProps {
  initialError?: string | null;
  signedInEmail?: string | null;
}

export function LoginForm({ initialError, signedInEmail }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    initialError === "unauthorized"
      ? "Your account is signed in, but it does not have admin or editor access in public.users."
      : null
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (!data.user) {
        setErrorMessage("Unable to verify user session. Please try again.");
        return;
      }

      // Route cleanly based on the 6-tier RBAC hierarchy
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!profile || !isValidRole(profile.role)) {
        setErrorMessage(
          "Signed in successfully, but this account is not yet configured in public.users. Contact a Hub administrator."
        );
        return;
      }

      if (hasMinRole(profile.role, "admin")) {
        toast.success("Welcome back to IEEE Kerala Hub Admin");
        router.push("/admin");
        router.refresh();
        return;
      }

      if (profile.role === "tech") {
        toast.success("Redirecting to Tech Content Studio");
        router.push("/portal/tech");
        router.refresh();
        return;
      }

      toast.success("Redirecting to your portal");
      router.push(getRoleHomePath(profile.role));
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred while signing in."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setErrorMessage(null);
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
          <Zap className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          IEEE Kerala Hub Admin
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your authorized editor or administrator account.
        </p>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-base">Staff Sign In</CardTitle>
          <CardDescription>
            Protected by Supabase Authentication &amp; role-based access control.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="space-y-2">
                <p className="leading-relaxed">{errorMessage}</p>
                {initialError === "unauthorized" && signedInEmail && (
                  <p className="text-[11px] opacity-85">
                    Current session: <span className="font-medium">{signedInEmail}</span>
                  </p>
                )}
                {initialError === "unauthorized" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="h-7 text-xs"
                  >
                    {signingOut ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <LogOut className="h-3 w-3" />
                    )}
                    Sign out &amp; switch account
                  </Button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="editor@ieeekerala.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  disabled={submitting}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in to Admin Console"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to public site
        </Link>
      </div>
    </div>
  );
}
