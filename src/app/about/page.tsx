import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  HeartHandshake,
  Mail,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { ScrollProgressBar, FadeInUp } from "@/components/motion/motion-primitives";
import { AboutTeamGrid } from "@/components/public/about-team-grid";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about IEEE Kerala Hub — a student-driven platform connecting Kerala engineering students with IEEE opportunities, scholarships, events, and tech updates.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Us | IEEE Kerala Hub",
    description:
      "Meet the student-led team connecting Kerala engineering students with verified IEEE opportunities, scholarships, events, and tech updates.",
    url: "/about",
    siteName: "IEEE Kerala Hub",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "About IEEE Kerala Hub", type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us | IEEE Kerala Hub",
    description:
      "Meet the student-led team connecting Kerala engineering students with verified IEEE opportunities, scholarships, events, and tech updates.",
    images: ["/og-image.png"],
  },
};

const MISSION_PILLARS = [
  {
    title: "Clarity Over Noise",
    description:
      "Replace scattered forwards and buried announcements with one calm, structured hub where deadlines are easy to spot.",
    icon: Compass,
    accent: "bg-sky-100 text-[#00629B] dark:bg-sky-950/80 dark:text-sky-400",
  },
  {
    title: "Kerala-Wide Reach",
    description:
      "Curated specifically for engineering students across Student Branches and technical societies throughout Kerala.",
    icon: MapPin,
    accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400",
  },
  {
    title: "Verified & Timely",
    description:
      "Every opportunity is reviewed before it appears in the feed so students can trust links, dates, and summaries.",
    icon: ShieldCheck,
    accent: "bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-400",
  },
  {
    title: "Community Driven",
    description:
      "Built by students, for students — focused on learning, collaboration, and turning awareness into real impact.",
    icon: HeartHandshake,
    accent: "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-400",
  },
];

const HERO_HIGHLIGHTS = [
  {
    label: "100% Student-Built",
    detail: "Created by IEEE PES ExeCom members",
  },
  {
    label: "Curated & Verified",
    detail: "Scholarships, events, calls & tech news",
  },
  {
    label: "Built for Kerala",
    detail: "Connecting campuses across the state",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollProgressBar />
      <SiteHeader />

      <main id="main-content" className="bg-liquid-atmosphere flex-1 -mt-16 overflow-x-clip">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/60 pt-24 pb-12 sm:pt-32 sm:pb-24">
          {/* Architectural grid + ambient light orbs */}
          <div
            aria-hidden="true"
            className="bg-ieee-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_38%,transparent_80%)]"
          />
          <div
            aria-hidden="true"
            className="animate-float-slow pointer-events-none absolute -top-20 -left-24 h-80 w-80 rounded-full bg-[#00629B]/18 blur-3xl dark:bg-sky-500/18"
          />
          <div
            aria-hidden="true"
            className="animate-float-delayed pointer-events-none absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-emerald-400/18 blur-3xl dark:bg-emerald-500/15"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FadeInUp>
              <div className="mx-auto max-w-3xl text-center">
                <div className="liquid-glass-pill animate-float-slow inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[#004f7c] dark:text-sky-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Student-Driven Initiative · Kerala
                </div>

                <h1 className="mt-5 font-display text-[2rem] leading-[1.12] font-extrabold tracking-tight text-foreground sm:mt-6 sm:text-5xl lg:text-6xl">
                  About{" "}
                  <span className="bg-gradient-to-r from-[#00629B] via-sky-500 to-emerald-500 bg-clip-text text-transparent dark:from-sky-300 dark:via-cyan-300 dark:to-emerald-300">
                    IEEE Kerala Hub
                  </span>
                </h1>

                <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  A student-driven platform built to connect Kerala students with IEEE
                  opportunities, scholarships, events, and tech updates.
                </p>

                <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                  <Button asChild size="lg" className="liquid-glass-cta h-11 w-full rounded-full px-6 text-white sm:w-auto dark:text-[#051324]">
                    <Link href="/opportunities">
                      Explore Opportunities
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="liquid-glass-card h-11 w-full rounded-full px-6 sm:w-auto">
                    <Link href="#team">
                      <Users className="h-4 w-4" />
                      Meet the Team
                    </Link>
                  </Button>
                </div>
              </div>
            </FadeInUp>

            {/* Floating Liquid Glass Highlights Strip */}
            <div
              data-aos="fade-up"
              data-aos-delay={120}
              suppressHydrationWarning
              className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3"
            >
              {HERO_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="liquid-glass-card glow-border rounded-2xl px-5 py-4 text-center transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <p className="font-display text-sm font-bold text-foreground sm:text-base">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-[13px]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Our Mission Section */}
        <section id="mission" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div data-aos="fade-right" suppressHydrationWarning className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Our Mission
              </p>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Helping every student in Kerala discover what comes next.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Every week, valuable scholarships, IEEE &amp; IEEE PES calls, workshops,
                internships, and campus fests open across Kerala — yet too many students miss
                them simply because announcements are scattered across dozens of chat groups
                and websites.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                IEEE Kerala Hub brings those opportunities into one clean, trustworthy,
                student-first destination. Our mission is simple: lower the barrier to
                discovery so students spend less time searching and more time building,
                learning, and leading.
              </p>
              <div className="pt-2">
                <Link
                  href="/newsletter"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  Receive our weekly verified digest
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {MISSION_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    data-aos="fade-left"
                    data-aos-delay={idx * 90}
                    suppressHydrationWarning
                    className="h-full"
                  >
                    <div className="liquid-glass-card glow-border group h-full rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${pillar.accent}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Meet the Team Section */}
        <section
          id="team"
          className="scroll-mt-20 border-y border-border/70 bg-muted/30 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div data-aos="fade-up" suppressHydrationWarning className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                The People Behind the Hub
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Meet the Team
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Student builders and editors from MEA Engineering College committed to making
                IEEE opportunities accessible across Kerala.
              </p>
            </div>

            <AboutTeamGrid />
          </div>
        </section>

        {/* Join Our Team / Contact Us Section */}
        <section id="contact" className="scroll-mt-20 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="zoom-in"
              suppressHydrationWarning
              className="liquid-glass-card glow-border relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#00629B]/[0.09] via-card/60 to-emerald-500/[0.09] p-7 shadow-lg sm:p-10 lg:p-12 dark:from-sky-500/[0.12] dark:via-card/55 dark:to-emerald-500/[0.09]"
            >
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div data-aos="fade-right" data-aos-delay={80} suppressHydrationWarning className="space-y-4 lg:col-span-7">
                  <Badge variant="outline" className="border-primary/30 bg-card/80 text-primary">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Join Our Team · Contact Us
                  </Badge>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                    Want to contribute or share an opportunity?
                  </h2>
                  <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                    Whether you are a student branch volunteer with an upcoming event, a writer
                    who wants to curate updates, or a developer eager to build tools for the
                    community, we would love to hear from you.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Reach out directly to our Project Lead{" "}
                    <a
                      href="https://www.linkedin.com/in/aman-shamil-a-h-ab54372a8/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary hover:underline"
                    >
                      Aman Shamil A H on LinkedIn
                    </a>{" "}
                    to collaborate or suggest features.
                  </p>
                </div>

                <div data-aos="fade-left" data-aos-delay={140} suppressHydrationWarning className="lg:col-span-5">
                  <div className="liquid-glass-card flex flex-col gap-3 rounded-2xl p-6 shadow-md">
                    <Button asChild size="lg" className="liquid-glass-cta w-full justify-between rounded-xl text-white dark:text-[#051324]">
                      <Link href="/newsletter">
                        <span className="inline-flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          Subscribe to Weekly Digest
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg" className="w-full justify-between rounded-xl bg-background/60">
                      <Link href="/ai-assistant">
                        <span className="inline-flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          Chat with IEEE CHAT BOT
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="ghost" size="sm" className="mt-1 w-full justify-center">
                      <Link href="/opportunities">
                        Browse all verified opportunities
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
