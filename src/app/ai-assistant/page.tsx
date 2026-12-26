import Link from "next/link";
import {
  CheckCircle2,
  Settings,
  Sparkles,
} from "lucide-react";
import { getCurrentUserSession } from "@/lib/auth";
import { getInstinctSettings } from "@/lib/instinct/settings";
import {
  type AssistantRoleScope,
} from "@/lib/instinct/config";
import { hasMinRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { InstinctAssistant } from "@/components/ai/instinct-assistant";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "IEEE CHAT BOT",
  description:
    "Ask IEEE CHAT BOT about verified scholarships, events, jobs, and IEEE & PES updates.",
};

const HELPFUL_TOPICS = [
  "Open scholarships & grant deadlines",
  "Upcoming hackathons, fests & workshops in Kerala",
  "Latest IEEE & IEEE PES chapter updates",
  "Engineering internships & graduate openings",
  "Subscription plans & weekly digest info",
];

export default async function AiAssistantPage() {
  const [session, settings] = await Promise.all([
    getCurrentUserSession(),
    getInstinctSettings(),
  ]);

  const roleScope: AssistantRoleScope = session?.profile.role ?? "public";
  const canConfigure = session ? hasMinRole(session.profile.role, "admin") : false;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-muted/20">
        <section className="border-b border-border bg-ieee-grid">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/90 px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  IEEE Kerala Hub
                </div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  IEEE CHAT BOT
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Ask about verified events, scholarships, jobs, and IEEE &amp; PES updates across Kerala.
                </p>
              </div>
              {canConfigure && (
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/settings/ai">
                    <Settings className="h-3.5 w-3.5" />
                    AI Settings
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Chat Window */}
            <div className="lg:col-span-8">
              <InstinctAssistant
                variant="inline"
                roleScope={roleScope}
                settings={settings}
                className="h-[640px]"
              />
            </div>

            {/* Sidebar: Helpful Topics */}
            <div className="space-y-5 lg:col-span-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">What You Can Ask</CardTitle>
                  <CardDescription>
                    Search verified scholarships, events, jobs, and IEEE &amp; PES updates.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {HELPFUL_TOPICS.map((topic) => (
                      <li key={topic} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                  {!session && (
                    <div className="pt-2 border-t border-border">
                      <Button asChild size="sm" className="w-full">
                        <Link href="/login?next=/ai-assistant">Sign in to your account</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
