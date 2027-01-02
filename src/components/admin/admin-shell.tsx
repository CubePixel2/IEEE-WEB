"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  LayoutDashboard,
  ClipboardCheck,
  Briefcase,
  Globe,
  Users,
  Sparkles,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Zap,
  ShieldCheck,
  Loader2,
  UserCog,
  Wrench,
  Terminal,
  Bot,
  Settings,
  CreditCard,
  Quote,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ROLE_DEFINITIONS } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { NewUserNotification } from "@/components/admin/new-user-notification";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/controls";
import type { UserRole } from "@/types/database";

interface AdminShellProps {
  user: {
    email: string;
    fullName: string;
    role: UserRole;
  };
  pendingCount: number;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
  badge?: number;
}

export function AdminShell({ user, pendingCount, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const roleDef = ROLE_DEFINITIONS[user.role];

  const navItems: NavItem[] = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard, matchExact: true },
    ...(user.role === "admin" || user.role === "dev"
      ? [{ label: "Analytics", href: "/admin/analytics", icon: BarChart3 }]
      : []),
    {
      label: "Verification Queue",
      href: "/admin/verification",
      icon: ClipboardCheck,
      badge: pendingCount,
    },
    { label: "Opportunities", href: "/admin/opportunities", icon: Briefcase },
    { label: "Success Stories", href: "/admin/stories", icon: Quote },
    { label: "Data Sources", href: "/admin/sources", icon: Globe },
    { label: "Subscribers", href: "/admin/subscribers", icon: Users },
    { label: "Users & Roles", href: "/admin/users", icon: UserCog },
    { label: "Payments", href: "/admin/payments", icon: CreditCard },
    { label: "AI Pipeline & Digest", href: "/admin/pipeline", icon: Sparkles },
    { label: "AI Assistant", href: "/ai-assistant", icon: Bot },
    { label: "AI Settings", href: "/admin/settings/ai", icon: Settings },
    { label: "Tech Studio", href: "/portal/tech", icon: Wrench },
    ...(user.role === "dev"
      ? [{ label: "Dev Panel", href: "/dev", icon: Terminal }]
      : []),
  ];

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out successfully");
      router.push("/login");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sign out");
      setSigningOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 px-5 border-b border-border">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-none tracking-tight text-foreground truncate">
              IEEE Kerala Hub
            </p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground leading-none">
              Staff Console
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {navItems.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                    active
                      ? "bg-white/20 text-primary-foreground"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                  )}
                >
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 space-y-3 border-t border-border">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <span>View Live Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>

        <div className="rounded-xl bg-muted/60 p-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold uppercase">
              {(user.fullName || user.email).slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.fullName || user.email}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <Separator className="my-2.5" />
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                roleDef.badgeClass
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              {roleDef.shortLabel}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const currentNav = navItems.find((n) => isActive(n));

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-border bg-card">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-card shadow-2xl transition-transform duration-200 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Mobile admin navigation"
      >
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </Button>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold tracking-tight text-foreground truncate">
                {currentNav?.label ?? "Admin Console"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="truncate max-w-[180px]">{user.email}</span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                  roleDef.badgeClass
                )}
              >
                {roleDef.label}
              </span>
            </div>
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="hidden sm:inline-flex"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign out
            </Button>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <NewUserNotification actorRole={user.role} />
    </div>
  );
}
