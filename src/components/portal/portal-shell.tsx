"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  Crown,
  ExternalLink,
  Loader2,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Terminal,
  UserCheck,
  Users,
  Wrench,
  X,
  Zap,
  Bot,
  Settings,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  evaluateSubscription,
  getRoleHomePath,
  hasMinRole,
  PORTAL_LIST,
  ROLE_DEFINITIONS,
} from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/controls";
import type { UserProfile, UserRole } from "@/types/database";

interface PortalShellProps {
  profile: UserProfile;
  email: string;
  pageTitle?: string;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
  tag?: string;
}

function getPortalIcon(id: UserRole) {
  switch (id) {
    case "ieee_member":
      return UserCheck;
    case "ieee_pes_member":
      return Zap;
    case "ieee_execom":
      return Crown;
    case "tech":
      return Wrench;
    case "admin":
      return ShieldCheck;
    case "dev":
      return Terminal;
  }
}

export function PortalShell({ profile, email, pageTitle, children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const roleDef = ROLE_DEFINITIONS[profile.role];
  const subEval = evaluateSubscription({
    role: profile.role,
    college: profile.college,
    execomVerified: profile.execom_verified,
    subscriptionStatus: profile.subscription_status,
    subscriptionExpiresAt: profile.subscription_expires_at,
  });

  // Strictly show ONLY staff/management portals the user's rank allows them to see.
  const navItems: NavItem[] = React.useMemo(() => {
    const items: NavItem[] = [];

    for (const portal of PORTAL_LIST) {
      if (hasMinRole(profile.role, portal.minRole)) {
        items.push({
          label: portal.title,
          href: portal.href,
          icon: getPortalIcon(portal.id),
          matchExact: portal.href === "/admin",
        });
      }
    }

    items.push({
      label: "AI Assistant",
      href: "/ai-assistant",
      icon: Bot,
    });

    if (hasMinRole(profile.role, "admin")) {
      items.push({
        label: "Users & Roles",
        href: "/admin/users",
        icon: Users,
      });
      items.push({
        label: "AI Settings",
        href: "/admin/settings/ai",
        icon: Settings,
      });
    }

    return items;
  }, [profile.role]);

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
      <div className="flex h-16 items-center gap-3 px-5 border-b border-border">
        <Link
          href={getRoleHomePath(profile.role)}
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-none tracking-tight text-foreground truncate">
              IEEE Kerala Hub
            </p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground leading-none">
              {roleDef.shortLabel} Portal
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

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Portal navigation">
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
                    active
                      ? "text-primary-foreground"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.tag && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    active
                      ? "bg-white/20 text-primary-foreground"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                  )}
                >
                  {item.tag}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 space-y-3 border-t border-border">
        <Link
          href="/"
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <span>Public Hub</span>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>

        <div className="rounded-xl bg-muted/60 p-3 space-y-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold uppercase">
              {(profile.full_name || email).slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {profile.full_name || "IEEE Member"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">{email}</p>
            </div>
          </div>

          {profile.college && (
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Building2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{profile.college}</span>
            </div>
          )}

          <Separator />

          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                roleDef.badgeClass
              )}
            >
              <Shield className="h-3 w-3" />
              {roleDef.shortLabel} · L{roleDef.level}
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
        aria-label="Mobile portal navigation"
      >
        {sidebarContent}
      </aside>

      {/* Main Area */}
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
            <p className="font-display text-base font-semibold tracking-tight text-foreground truncate">
              {pageTitle ?? currentNav?.label ?? "Portal"}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {profile.college && (
              <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground max-w-[200px] truncate">
                <Building2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{profile.college}</span>
              </span>
            )}
            <Badge
              variant={
                subEval.hasAccess
                  ? subEval.isMeaExempt || subEval.isFree
                    ? "success"
                    : "default"
                  : "warning"
              }
              className="hidden sm:inline-flex"
            >
              {subEval.statusLabel}
            </Badge>
            <span
              className={cn(
                "hidden md:inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                roleDef.badgeClass
              )}
            >
              {roleDef.label}
            </span>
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
    </div>
  );
}
