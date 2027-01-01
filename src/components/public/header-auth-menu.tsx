"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bell,
  Bookmark,
  ChevronDown,
  CreditCard,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  Terminal,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { createClient } from "@/lib/supabase/client";
import { hasMinRole, isValidRole, type UserRole } from "@/lib/rbac";
import { Button } from "@/components/ui/button";

interface SignedInUser {
  email: string;
  fullName: string;
  role: UserRole | null;
}

function useHeaderAuthUser() {
  const [user, setUser] = React.useState<SignedInUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function load() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!active) return;
      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("full_name, role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (!active) return;
      const email = authUser.email ?? "";
      const fallbackName = email.split("@")[0] || "Account";
      setUser({
        email,
        fullName: (profile?.full_name || "").trim() || fallbackName,
        role: profile && isValidRole(profile.role) ? profile.role : null,
      });
      setLoading(false);
    }

    void load();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        setLoading(false);
      } else {
        void load();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { user, loading };
}

export function HeaderAuthMenu({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const { user, loading } = useHeaderAuthUser();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out");
      onNavigate?.();
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    } finally {
      setSigningOut(false);
    }
  };

  if (mobile) {
    if (!user) {
      return (
        <Button
          asChild
          className="w-full bg-[#00629B] text-white hover:bg-[#004f7c] dark:bg-sky-500 dark:text-[#051324] dark:hover:bg-sky-400"
          onClick={onNavigate}
        >
          <Link href="/login">
            <LogIn className="h-4 w-4" />
            Sign In
          </Link>
        </Button>
      );
    }

    const canTech = user.role ? hasMinRole(user.role, "tech") : false;
    const canAdmin = user.role ? hasMinRole(user.role, "admin") : false;
    const canDev = user.role ? hasMinRole(user.role, "dev") : false;

    const mobileBtnClass = "h-8 w-full justify-start gap-2 px-3 text-xs";

    return (
      <div className="space-y-1.5">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-muted/60 px-3 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold uppercase text-primary">
            {user.fullName.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">{user.fullName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
          <Link href="/profile">
            <UserIcon className="h-3.5 w-3.5" />
            My Profile
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
          <Link href="/saved">
            <Bookmark className="h-3.5 w-3.5" />
            Saved Opportunities
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
          <Link href="/settings">
            <Bell className="h-3.5 w-3.5" />
            Email Alerts
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
          <Link href="/subscription">
            <CreditCard className="h-3.5 w-3.5" />
            Subscription
          </Link>
        </Button>
        {canTech && (
          <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
            <Link href="/portal/tech">
              <Wrench className="h-3.5 w-3.5" />
              Content Studio
            </Link>
          </Button>
        )}
        {canAdmin && (
          <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
            <Link href="/admin">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Panel
            </Link>
          </Button>
        )}
        {canDev && (
          <Button asChild variant="outline" size="sm" className={mobileBtnClass} onClick={onNavigate}>
            <Link href="/dev">
              <Terminal className="h-3.5 w-3.5" />
              Dev Panel
            </Link>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-1 h-8 w-full justify-start gap-2 px-3 text-xs text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
          Sign Out
        </Button>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <Button
        asChild
        size="sm"
        className="liquid-glass-cta hidden h-9 rounded-full px-4 text-white transition-transform hover:scale-[1.03] active:scale-[0.98] sm:inline-flex dark:text-[#051324]"
      >
        <Link href="/login">
          <LogIn className="h-3.5 w-3.5" />
          Sign In
        </Link>
      </Button>
    );
  }

  const firstName = user.fullName.split(/\s+/)[0] || "Account";
  const canTech = user.role ? hasMinRole(user.role, "tech") : false;
  const canAdmin = user.role ? hasMinRole(user.role, "admin") : false;
  const canDev = user.role ? hasMinRole(user.role, "dev") : false;

  const menuItemClass =
    "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground outline-none transition-colors hover:bg-primary/10 focus:bg-primary/10";

  return (
    <DropdownMenuPrimitive.Root modal={false}>
      <DropdownMenuPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="liquid-glass-pill hidden h-9 items-center gap-2 rounded-full pl-1.5 pr-3 text-xs font-semibold text-foreground transition-transform hover:scale-[1.02] active:scale-[0.98] sm:inline-flex cursor-pointer"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#00629B] text-[11px] font-bold uppercase text-white dark:bg-sky-500 dark:text-[#051324]">
            {user.fullName.slice(0, 1)}
          </span>
          <span className="max-w-[110px] truncate">{firstName}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
        </button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="liquid-glass-modal z-[60] w-56 rounded-2xl p-1.5 text-foreground shadow-xl"
        >
          <DropdownMenuPrimitive.Label className="px-2.5 py-2 font-normal">
            <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </DropdownMenuPrimitive.Label>
          <DropdownMenuPrimitive.Separator className="my-1 h-px bg-border/70" />
          <DropdownMenuPrimitive.Item asChild>
            <Link href="/profile" className={menuItemClass}>
              <UserIcon className="h-4 w-4 text-muted-foreground" />
              My Profile
            </Link>
          </DropdownMenuPrimitive.Item>
          <DropdownMenuPrimitive.Item asChild>
            <Link href="/saved" className={menuItemClass}>
              <Bookmark className="h-4 w-4 text-muted-foreground" />
              Saved Opportunities
            </Link>
          </DropdownMenuPrimitive.Item>
          <DropdownMenuPrimitive.Item asChild>
            <Link href="/settings" className={menuItemClass}>
              <Bell className="h-4 w-4 text-muted-foreground" />
              Email Alerts
            </Link>
          </DropdownMenuPrimitive.Item>
          <DropdownMenuPrimitive.Item asChild>
            <Link href="/subscription" className={menuItemClass}>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              Subscription
            </Link>
          </DropdownMenuPrimitive.Item>
          {canTech && (
            <DropdownMenuPrimitive.Item asChild>
              <Link href="/portal/tech" className={menuItemClass}>
                <Wrench className="h-4 w-4 text-muted-foreground" />
                Content Studio
              </Link>
            </DropdownMenuPrimitive.Item>
          )}
          {canAdmin && (
            <DropdownMenuPrimitive.Item asChild>
              <Link href="/admin" className={menuItemClass}>
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Admin Panel
              </Link>
            </DropdownMenuPrimitive.Item>
          )}
          {canDev && (
            <DropdownMenuPrimitive.Item asChild>
              <Link href="/dev" className={menuItemClass}>
                <Terminal className="h-4 w-4 text-muted-foreground" />
                Dev Panel
              </Link>
            </DropdownMenuPrimitive.Item>
          )}
          <DropdownMenuPrimitive.Separator className="my-1 h-px bg-border/70" />
          <DropdownMenuPrimitive.Item
            onSelect={(e) => {
              e.preventDefault();
              void handleSignOut();
            }}
            disabled={signingOut}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive outline-none transition-colors hover:bg-destructive/10 focus:bg-destructive/10"
          >
            {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            Sign Out
          </DropdownMenuPrimitive.Item>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
