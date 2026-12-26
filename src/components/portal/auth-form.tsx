"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  User,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  getRoleHomePath,
  hasMinRole,
  isValidRole,
  type UserRole,
} from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath?: string | null;
  initialError?: string | null;
  signedInEmail?: string | null;
}

function getSafeNextPath(nextPath?: string | null): string | null {
  if (!nextPath) return null;
  if (!nextPath.startsWith("/") || nextPath.startsWith("//")) return null;
  return nextPath;
}

function isRetiredPortalPath(path: string): boolean {
  return (
    path === "/portal" ||
    path === "/portal/" ||
    path.startsWith("/portal/member") ||
    path.startsWith("/portal/pes") ||
    path.startsWith("/portal/execom")
  );
}

export function AuthForm({ mode, nextPath, initialError, signedInEmail }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const safeNext = getSafeNextPath(nextPath);

  const [fullName, setFullName] = React.useState("");
  const [college, setCollege] = React.useState("");
  const [ieeeMemberId, setIeeeMemberId] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    initialError === "unauthorized"
      ? "Your account does not have access to that area. Sign in with another account or open your portal."
      : null
  );
  const [signupCompleteEmail, setSignupCompleteEmail] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const supabase = createClient();

      if (isSignup) {
        if (fullName.trim().length < 2) {
          setErrorMessage("Please enter your full name.");
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setErrorMessage("Password must be at least 6 characters.");
          setSubmitting(false);
          return;
        }

        const trimmedMemberId = ieeeMemberId.trim();
        if (!trimmedMemberId || !/^[A-Za-z0-9-]{4,32}$/.test(trimmedMemberId)) {
          setErrorMessage("Please enter a valid IEEE Membership ID (4–32 letters/digits).");
          setSubmitting(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              college: college.trim(),
              ieee_member_id: trimmedMemberId,
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session && data.user) {
          toast.success("Account created! Welcome to IEEE Kerala Hub.");
          const signupTarget =
            safeNext && !isRetiredPortalPath(safeNext) ? safeNext : "/";
          router.push(signupTarget);
          router.refresh();
          return;
        }

        setSignupCompleteEmail(email.trim());
        toast.success("Check your email to confirm your account.");
        return;
      }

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

      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      const userRole: UserRole =
        profile && isValidRole(profile.role) ? profile.role : "ieee_member";

      // Only honor ?next if it is not a retired member portal and the user's role is authorized
      let target = getRoleHomePath(userRole);
      if (safeNext && !isRetiredPortalPath(safeNext)) {
        const needsDev = safeNext.startsWith("/dev") || safeNext.startsWith("/portal/dev");
        const needsAdmin = safeNext.startsWith("/admin");
        const needsTech = safeNext.startsWith("/portal/tech");

        if (needsDev && !hasMinRole(userRole, "dev")) {
          target = getRoleHomePath(userRole);
        } else if (needsAdmin && !hasMinRole(userRole, "admin")) {
          target = getRoleHomePath(userRole);
        } else if (needsTech && !hasMinRole(userRole, "tech")) {
          target = getRoleHomePath(userRole);
        } else {
          target = safeNext;
        }
      }

      toast.success("Signed in successfully");
      router.push(target);
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again."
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
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    } finally {
      setSigningOut(false);
    }
  };

  if (signupCompleteEmail) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-md space-y-6"
      >
        <Card className="shadow-lg border-emerald-200/80 dark:border-emerald-800/60">
          <CardHeader className="text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl">Verify your email</CardTitle>
            <CardDescription>
              We sent a confirmation link to{" "}
              <span className="font-semibold text-foreground">{signupCompleteEmail}</span>. Confirm
              it to start using your IEEE Kerala Hub account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href="/login">Go to Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="w-full max-w-md space-y-6"
    >
      <div className="text-center space-y-2">
        <Link
          href="/"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105"
        >
          <Zap className="h-6 w-6" />
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          {isSignup ? "Join IEEE Kerala Hub" : "Sign In"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isSignup
            ? "Create your account to explore verified IEEE & tech opportunities."
            : "Sign in to access your IEEE Kerala Hub account."}
        </p>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-base">
            {isSignup ? "Create Account" : "Sign In"}
          </CardTitle>
          <CardDescription>
            {isSignup
              ? "Enter your details below to get started."
              : "Enter your credentials to continue."}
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
                {signedInEmail && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] opacity-85">Signed in as {signedInEmail}</span>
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
                      Sign out
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="space-y-1.5">
                <Label htmlFor="auth-full-name">Full name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-full-name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="e.g. Ananya Nair"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-9"
                    disabled={submitting}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="auth-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="student@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  disabled={submitting}
                />
              </div>
            </div>

            {isSignup && (
              <div className="space-y-1.5">
                <Label htmlFor="auth-ieee-id">IEEE Membership ID</Label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-ieee-id"
                    type="text"
                    autoComplete="off"
                    inputMode="text"
                    required
                    maxLength={32}
                    placeholder="e.g. 99123456"
                    value={ieeeMemberId}
                    onChange={(e) => setIeeeMemberId(e.target.value)}
                    className="pl-9"
                    disabled={submitting}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="auth-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  required
                  minLength={isSignup ? 6 : undefined}
                  placeholder={isSignup ? "Minimum 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  disabled={submitting}
                />
              </div>
            </div>

            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="auth-college">College / Student Branch</Label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-college"
                    type="text"
                    placeholder="e.g. College of Engineering Trivandrum"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    className="pl-9"
                    disabled={submitting}
                  />
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isSignup ? "Creating account..." : "Signing in..."}
                </>
              ) : isSignup ? (
                "Create Free Account"
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <div className="pt-2 border-t border-border text-center text-xs text-muted-foreground">
            {isSignup ? (
              <>
                Already have an account?{" "}
                <Link
                  href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"}
                  className="font-semibold text-primary hover:underline"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to IEEE Kerala Hub?{" "}
                <Link
                  href={safeNext ? `/signup?next=${encodeURIComponent(safeNext)}` : "/signup"}
                  className="font-semibold text-primary hover:underline"
                >
                  Create a free account
                </Link>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center text-sm text-muted-foreground px-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to public site
        </Link>
      </div>
    </motion.div>
  );
}
