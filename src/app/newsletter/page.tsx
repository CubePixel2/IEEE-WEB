import type { Metadata } from "next";
import { Mail, MessageSquare, ShieldCheck, Calendar, Sparkles, CheckCircle2 } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Weekly Digest Newsletter",
  description:
    "Subscribe to the weekly Monday IEEE Kerala Hub email digest for verified IEEE & PES updates, scholarships, emerging tech news, and events.",
};

const DIGEST_INCLUDES = [
  {
    title: "IEEE & PES Highlights",
    description: "Official calls for volunteers, chapter grants, society competitions, and Kerala Section announcements.",
  },
  {
    title: "Emerging Tech Briefs",
    description: "Concise, student-friendly summaries of AI, power grids, semiconductors, robotics, and sustainable energy shifts.",
  },
  {
    title: "Scholarships & Fellowships",
    description: "Verified funding opportunities with clear eligibility notes and upcoming deadline countdowns.",
  },
  {
    title: "Campus Events & Fests",
    description: "Hackathons, workshops, conferences, and flagship tech fests hosted across Kerala colleges.",
  },
];

export default function NewsletterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-border bg-ieee-grid">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/45 via-background/75 to-background"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid items-start gap-12 lg:grid-cols-12">
              {/* Left Editorial Info */}
              <div className="lg:col-span-6 space-y-6">
                <Badge variant="outline" className="border-primary/30 bg-card/90 text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Weekly Student Digest
                </Badge>

                <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                  One calm briefing. Every Monday morning.
                </h1>

                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Instead of losing track of important IEEE announcements across dozens of groups,
                  receive a single, human-verified roundup tailored for engineering students in
                  Kerala.
                </p>

                {/* Feature highlights */}
                <div className="grid gap-4 pt-2 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-xs">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-[#00629B] dark:bg-sky-950/70 dark:text-sky-400">
                      <Calendar className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-3 font-display text-sm font-bold text-foreground">
                      Monday Morning Delivery
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Delivered once a week so your inbox stays clean while you never miss a key deadline.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-xs">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
                      <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-foreground">
                        WhatsApp Alerts
                      </h2>
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Soon
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Opt in now to get early access when instant closing-soon WhatsApp alerts launch.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong>Privacy first:</strong> Your email and optional WhatsApp number are used
                    strictly for verified IEEE Kerala Hub digests—never sold or shared with third
                    parties. One-click unsubscribe is included in every issue.
                  </p>
                </div>
              </div>

              {/* Right Signup Card */}
              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-[#00629B]/5 sm:p-8">
                  <div className="mb-6 flex items-center gap-3 border-b border-border pb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Mail className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Subscribe for Free
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Takes less than 30 seconds
                      </p>
                    </div>
                  </div>
                  <NewsletterForm />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What's inside */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Inside Every Issue
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Curated across all four Kerala Hub tracks
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {DIGEST_INCLUDES.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
