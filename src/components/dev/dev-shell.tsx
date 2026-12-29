"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Terminal,
  ShieldCheck,
  Users,
  Settings,
  Wrench,
  LayoutGrid,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Loader2,
  Bot,
  Activity,
  CreditCard,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { NewUserNotification } from "@/components/admin/new-user-notification";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/controls";

interface DevShellProps {
  user: {
    email: string;
    fullName: string;
  };
  children: React.ReactNode;
}

const DEV_NAV = [
  { label: "System Overview", href: "/dev", icon: Terminal, matchExact: true },
  { label: "Admin Panel", href: "/admin", icon: ShieldCheck },
  { label: "Users & Roles", href: "/admin/users", icon: Users },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "AI Settings", href: "/admin/settings/ai", icon: Settings },
  { label: "Pipeline & Digest", href: "/admin/pipeline", icon: Activity },
  { label: "Tech Studio", href: "/portal/tech", icon: Wrench },
  { label: "Public Site", href: "/", icon: LayoutGrid, matchExact: true },
  { label: "AI Assistant", href: "/ai-assistant", icon: Bot },
];

export function DevShell({ user, children }: DevShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string, matchExact?: boolean) =>
    matchExact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sign out");
      setSigningOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-border px-5">
        <Link href="/dev" className="flex items-center gap-2.5 rounded-lg">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-sm">
            <Terminal className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-none text-foreground truncate">
              IEEE Kerala Hub
            </p>
            <p className="mt-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 leading-none">
              Developer Panel · L6
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-1.5 text-muted-foreground hover:bg-secondary lg:hidden cursor-pointer"
          aria-label="Close dev menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Developer navigation">
        {DEV_NAV.map((item) => {
          const active = isActive(item.href, item.matchExact);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-cyan-700 text-white shadow-xs dark:bg-cyan-600"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border p-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
        >
          <span>View Live Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>

        <div className="rounded-xl bg-muted/60 p-3 space-y-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              {user.fullName || user.email}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300">
              <Terminal className="h-3 w-3" />
              dev
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
            >
              {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-border bg-card">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-card shadow-2xl transition-transform duration-200 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open developer menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </Button>
            <p className="font-display text-base font-semibold tracking-tight text-foreground truncate">
              Developer System Panel
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="hidden sm:inline-flex"
            >
              {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
              Sign out
            </Button>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <NewUserNotification actorRole="dev" />
    </div>
  );
}
