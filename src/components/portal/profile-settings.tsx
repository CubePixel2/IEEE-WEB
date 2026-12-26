"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Crown,
  IdCard,
  Loader2,
  Save,
  Sparkles,
  User,
} from "lucide-react";
import {
  evaluateSubscription,
  isMeaEngineeringCollege,
  MEA_EXEMPTION_COLLEGE,
  ROLE_DEFINITIONS,
} from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";
import type { UserProfile } from "@/types/database";

interface ProfileSettingsProps {
  profile: UserProfile;
  email: string;
  compact?: boolean;
  onUpdated?: (profile: UserProfile) => void;
}

export function ProfileSettings({ profile, email, compact = false, onUpdated }: ProfileSettingsProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(profile.full_name ?? "");
  const [college, setCollege] = React.useState(profile.college ?? "");
  const [ieeeMemberId, setIeeeMemberId] = React.useState(profile.ieee_member_id ?? "");
  const [execomPosition, setExecomPosition] = React.useState(profile.execom_position ?? "");
  const [saving, setSaving] = React.useState(false);

  const meaMatch = isMeaEngineeringCollege(college);
  const previewSub = evaluateSubscription({
    role: profile.role,
    college,
    execomVerified: profile.execom_verified,
    subscriptionStatus: profile.subscription_status,
    subscriptionExpiresAt: profile.subscription_expires_at,
  });
  const roleDef = ROLE_DEFINITIONS[profile.role];

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          college: college.trim(),
          ieee_member_id: ieeeMemberId.trim(),
          execom_position: execomPosition.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Failed to update profile");
      }
      toast.success("Profile saved");
      if (body.profile && onUpdated) {
        onUpdated(body.profile as UserProfile);
      }
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className={compact ? "text-base" : "text-lg"}>Profile &amp; Chapter Details</CardTitle>
            <CardDescription>
              Update your personal &amp; college details. Role and paid subscription status are
              managed exclusively by administrators.
            </CardDescription>
          </div>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
              roleDef.badgeClass
            )}
          >
            {roleDef.label}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Full Name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="prof-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9"
                  placeholder="Your full name"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-email">Account Email</Label>
              <Input id="prof-email" value={email} disabled className="opacity-75" />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="prof-college">College / Student Branch</Label>
                <button
                  type="button"
                  onClick={() => setCollege(MEA_EXEMPTION_COLLEGE)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                    meaMatch
                      ? "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                      : "border-border bg-secondary/70 text-secondary-foreground hover:bg-secondary"
                  )}
                >
                  Set {MEA_EXEMPTION_COLLEGE}
                </button>
              </div>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="prof-college"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="pl-9"
                  placeholder="e.g. MEA ENGINEERING COLLEGE"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-ieee-id">IEEE Member ID</Label>
              <div className="relative">
                <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="prof-ieee-id"
                  value={ieeeMemberId}
                  onChange={(e) => setIeeeMemberId(e.target.value)}
                  className="pl-9"
                  placeholder="e.g. 98765432"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-position">Execom Position (optional)</Label>
              <div className="relative">
                <Crown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="prof-position"
                  value={execomPosition}
                  onChange={(e) => setExecomPosition(e.target.value)}
                  className="pl-9"
                  placeholder="e.g. Chair, PES SBC"
                />
              </div>
            </div>
          </div>

          {/* Live waiver status preview */}
          <div
            className={cn(
              "rounded-xl border p-3.5 text-xs flex flex-wrap items-center justify-between gap-2",
              meaMatch && profile.role === "ieee_execom"
                ? "border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                : meaMatch
                ? "border-sky-200 bg-sky-50/80 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-200"
                : "border-border bg-muted/50 text-muted-foreground"
            )}
          >
            <div className="flex items-start gap-2 min-w-0">
              {meaMatch ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              )}
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  {previewSub.isMeaExempt
                    ? "Verified IEEE Execom Waiver Active"
                    : meaMatch && profile.role === "ieee_execom"
                    ? "Pending Admin Verification"
                    : "Subscription Status"}
                </p>
                <p className="leading-relaxed">
                  {previewSub.reason}
                </p>
              </div>
            </div>
            <Badge variant={previewSub.hasAccess ? "success" : "warning"}>
              {previewSub.statusLabel}
            </Badge>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
