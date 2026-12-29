"use client";

import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { TiltCard3D } from "@/components/motion/motion-primitives";

export interface TeamMember {
  name: string;
  initials: string;
  role: string;
  bio: string;
  linkedin?: string;
  github?: string;
  accentGradient: string;
  avatarGradient: string;
  badgeClass: string;
  glareColor: string;
  borderGlow: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Aman Shamil A H",
    initials: "AS",
    role: "Project Lead & Full Stack Developer",
    bio: "CSE student at MEA Engineering College and IEEE PES ExeCom member. Turned my team’s vision into a working web platform connecting Kerala's engineering students with IEEE updates, scholarships, internships, and jobs.",
    linkedin: "https://www.linkedin.com/in/aman-shamil-a-h-ab54372a8/",
    github: "https://github.com/CubePixel2",
    accentGradient: "from-[#00629B] via-sky-400 to-emerald-400",
    avatarGradient: "from-[#00629B] via-sky-500 to-cyan-400",
    badgeClass:
      "border-sky-200/80 bg-sky-50/90 text-[#004f7c] dark:border-sky-500/35 dark:bg-sky-950/70 dark:text-sky-300",
    glareColor: "rgba(56, 189, 248, 0.24)",
    borderGlow: "hover:border-sky-400/60 hover:shadow-sky-500/15",
  },
  {
    name: "Fahma",
    initials: "FA",
    role: "Content Manager",
    bio: "CSE student at MEA Engineering College and IEEE PES ExeCom member.",
    accentGradient: "from-emerald-500 via-teal-400 to-sky-400",
    avatarGradient: "from-emerald-600 via-teal-500 to-cyan-400",
    badgeClass:
      "border-emerald-200/80 bg-emerald-50/90 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/70 dark:text-emerald-300",
    glareColor: "rgba(16, 185, 129, 0.22)",
    borderGlow: "hover:border-emerald-400/60 hover:shadow-emerald-500/15",
  },
  {
    name: "Yedin Dev",
    initials: "YD",
    role: "Project Initiator & Coordinator",
    bio: "CSE student at MEA Engineering College and IEEE PES ExeCom member. Initiated the newsletter automation concept and contributes to project coordination, planning, and shaping ideas into solutions that make opportunities more accessible to students.",
    linkedin: "https://www.linkedin.com/in/yedin-dev-02a504380/",
    github: "https://github.com/yedindev16-a11y",
    accentGradient: "from-violet-600 via-indigo-400 to-sky-400",
    avatarGradient: "from-violet-600 via-indigo-500 to-sky-500",
    badgeClass:
      "border-violet-200/80 bg-violet-50/90 text-violet-800 dark:border-violet-500/35 dark:bg-violet-950/70 dark:text-violet-300",
    glareColor: "rgba(139, 92, 246, 0.22)",
    borderGlow: "hover:border-violet-400/60 hover:shadow-violet-500/15",
  },
];

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

export function AboutTeamGrid() {
  return (
    <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
      {TEAM_MEMBERS.map((member, idx) => {
        const hasLinks = Boolean(member.linkedin) || Boolean(member.github);

        return (
          <div
            key={member.name}
            data-aos="zoom-in-up"
            data-aos-delay={idx * 110}
            suppressHydrationWarning
            className="h-full"
          >
            <TiltCard3D
              maxTilt={7}
              glareColor={member.glareColor}
              className="h-full rounded-3xl"
            >
              <article
                className={cn(
                  "liquid-glass-card glow-border group relative flex h-full flex-col overflow-hidden rounded-3xl p-5 sm:p-7 transition-all duration-300",
                  "hover:-translate-y-1.5 hover:scale-[1.015] hover:shadow-2xl",
                  member.borderGlow
                )}
              >
                {/* Animated top gradient bar */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-50 bg-gradient-to-r opacity-75 transition-all duration-300 group-hover:scale-x-100 group-hover:opacity-100",
                    member.accentGradient
                  )}
                />

                {/* Subtle decorative orbital ring */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  fill="none"
                  className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 text-primary/10 transition-transform duration-700 ease-out group-hover:rotate-45 group-hover:text-primary/20"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="30"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                </svg>

                {/* Avatar + Identity */}
                <div className="relative flex items-center gap-4">
                  <div
                    className={cn(
                      "flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base sm:text-lg font-extrabold tracking-tight text-white shadow-lg ring-4 ring-white/70 transition-transform duration-300 group-hover:scale-105 dark:ring-white/10",
                      member.avatarGradient
                    )}
                    aria-hidden="true"
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                      {member.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1.5 font-medium whitespace-normal text-left leading-tight",
                        member.badgeClass
                      )}
                    >
                      {member.role}
                    </Badge>
                  </div>
                </div>

                {/* Bio */}
                <p className="relative mt-5 flex-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {member.bio}
                </p>

                {/* Social Links (only rendered when link exists) */}
                {hasLinks && (
                  <div className="relative mt-6 flex flex-wrap items-center gap-2.5 border-t border-border/60 pt-5">
                    {member.linkedin && (
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} on LinkedIn`}
                        className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-[#00629B] shadow-xs backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00629B]/50 hover:bg-[#00629B] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-[#051324]"
                      >
                        <LinkedInIcon className="h-3.5 w-3.5" />
                        LinkedIn
                        <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                      </a>
                    )}
                    {member.github && (
                      <a
                        href={member.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} on GitHub`}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-xs backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/40 hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/15 dark:bg-white/5 dark:text-foreground dark:hover:bg-white dark:hover:text-[#051324]"
                      >
                        <GitHubIcon className="h-3.5 w-3.5" />
                        GitHub
                        <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </article>
            </TiltCard3D>
          </div>
        );
      })}
    </div>
  );
}
