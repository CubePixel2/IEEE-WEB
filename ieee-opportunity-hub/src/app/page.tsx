import { format } from "date-fns";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const today = format(new Date(), "MMMM d, yyyy");

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-24 text-center">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
        <span>Initialized · {today}</span>
      </div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        IEEE Opportunity Hub
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground">
        Next.js 15 App Router project with TypeScript, Tailwind CSS, Supabase SSR,
        date-fns, and shadcn/ui (default style) ready to build on.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <a href="https://nextjs.org/docs" target="_blank" rel="noreferrer">
            Next.js 15 Docs <ArrowRight />
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href="https://supabase.com/docs" target="_blank" rel="noreferrer">
            Supabase Docs
          </a>
        </Button>
      </div>
    </main>
  );
}
