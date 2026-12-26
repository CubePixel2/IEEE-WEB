"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Save,
  Sparkles,
  Terminal,
  AlertTriangle,
} from "lucide-react";
import {
  isConfiguredPublishableKey,
  PLACEHOLDER_INSTINCT_KEY,
  type InstinctSettings,
} from "@/lib/instinct/config";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label, Switch, Separator } from "@/components/ui/controls";

interface InstinctSettingsManagerProps {
  initialSettings: InstinctSettings;
}

export function InstinctSettingsManager({ initialSettings }: InstinctSettingsManagerProps) {
  const [form, setForm] = React.useState<InstinctSettings>(initialSettings);
  const [saving, setSaving] = React.useState(false);

  const isLiveKey = isConfiguredPublishableKey(form.publishableKey);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.publishableKey.trim().startsWith("ist_pk_")) {
      toast.error("Publishable key must start with ist_pk_");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings/instinct", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save Instinct settings.");
      }
      setForm(data.settings);
      toast.success("Instinct AI settings saved to Supabase.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Instinct AI Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure your <span className="font-medium text-foreground">instinct.build</span>{" "}
            publishable key, floating widget visibility, and role-specific agent IDs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isLiveKey ? "success" : "warning"}>
            {isLiveKey ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Live Key Configured
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Placeholder Key Active
              </>
            )}
          </Badge>
          <Button asChild variant="outline" size="sm">
            <Link href="/ai-assistant" target="_blank">
              Open Assistant
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 text-primary" />
                API Credentials &amp; Visibility
              </CardTitle>
              <CardDescription>
                Publishable keys (`ist_pk_...`) are designed for client-side React embeds. Never paste a secret key here.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="publishableKey">Instinct Publishable Key</Label>
                <Input
                  id="publishableKey"
                  value={form.publishableKey}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, publishableKey: e.target.value }))
                  }
                  placeholder={PLACEHOLDER_INSTINCT_KEY}
                  className="font-mono text-sm"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Must start with <code className="rounded bg-muted px-1 py-0.5">ist_pk_</code>. Stored safely in{" "}
                  <code className="rounded bg-muted px-1 py-0.5">public.app_settings</code> (editable only by Admin/Dev).
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="defaultAgent">Default Agent ID</Label>
                  <Input
                    id="defaultAgent"
                    value={form.defaultAgent}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, defaultAgent: e.target.value }))
                    }
                    placeholder="default"
                    className="font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="welcomeTitle">Welcome Title</Label>
                  <Input
                    id="welcomeTitle"
                    value={form.welcomeTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, welcomeTitle: e.target.value }))
                    }
                    placeholder="Ask IEEE Kerala Hub AI"
                  />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="enabledSwitch" className="text-sm font-medium">
                    Enable AI Assistant
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Master toggle for /ai-assistant, Tech Studio, and Admin panels.
                  </p>
                </div>
                <Switch
                  id="enabledSwitch"
                  checked={form.enabled}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, enabled: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="floatingSwitch" className="text-sm font-medium">
                    Show Floating Chat Button
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Displays the animated bottom-right button on all public &amp; dashboard pages.
                  </p>
                </div>
                <Switch
                  id="floatingSwitch"
                  checked={form.floatingEnabled}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, floatingEnabled: checked }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                Role-Specific Agent IDs
              </CardTitle>
              <CardDescription>
                Map each IEEE Kerala Hub role tier to its corresponding agent configured in your instinct.build console.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["public", "Public Visitors"],
                  ["ieee_member", "IEEE Member (Paid)"],
                  ["ieee_pes_member", "IEEE PES Member (Free)"],
                  ["ieee_execom", "IEEE Execom"],
                  ["tech", "Tech Team (Content Ops)"],
                  ["admin", "Admin (Full Mgmt)"],
                  ["dev", "Developer (System)"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`agent-${key}`}>{label}</Label>
                  <Input
                    id={`agent-${key}`}
                    value={form.roleAgents[key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        roleAgents: {
                          ...prev.roleAgents,
                          [key]: e.target.value,
                        },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save AI Settings
            </Button>
          </div>
        </form>

        {/* Setup Checklist Sidebar */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Package Status</CardTitle>
              <CardDescription>
                `@instinct-build/react` adapter status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">
                <p className="font-semibold">Drop-in Adapter Active</p>
                <p className="mt-1">
                  Public npm currently returns <code>404</code> for <code>@instinct-build/react</code>.
                  Our adapter matches the exact <code>&lt;InstinctAgent /&gt;</code> props and runs live against
                  Supabase + Gemini right now.
                </p>
              </div>
              <ol className="list-decimal space-y-2 pl-4">
                <li>
                  Sign in at{" "}
                  <a
                    href="https://instinct.build/login"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    instinct.build/login
                  </a>{" "}
                  and create a project.
                </li>
                <li>
                  Create your role agents (or use <code>default</code>) and copy the{" "}
                  <code>ist_pk_...</code> publishable key.
                </li>
                <li>Paste the key into the form on the left and click <strong>Save AI Settings</strong>.</li>
                <li>
                  Once granted access to the npm package, install it and enable the 1-line import inside{" "}
                  <code className="rounded bg-muted px-1 py-0.5">
                    src/components/ai/instinct-agent-adapter.tsx
                  </code>
                  .
                </li>
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Terminal className="h-4 w-4 text-primary" />
                Swap Command
              </CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 text-[11px] text-sky-300">
                <code>npm install @instinct-build/react</code>
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
