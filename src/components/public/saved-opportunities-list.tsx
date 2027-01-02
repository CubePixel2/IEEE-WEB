"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Bookmark } from "lucide-react";
import { OpportunityCard } from "@/components/public/opportunity-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Opportunity } from "@/types/database";

export function SavedOpportunitiesList({
  initialItems,
}: {
  initialItems: Opportunity[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const [items, setItems] = React.useState<Opportunity[]>(initialItems);

  const handleBookmarkChange = (opportunityId: string, saved: boolean) => {
    if (!saved) {
      setItems((prev) => prev.filter((item) => item.id !== opportunityId));
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="No saved opportunities yet"
        description="Tap the bookmark icon on any IEEE update, scholarship, event, or job to save it here for quick access before deadlines close."
        actions={
          <Button asChild size="lg" className="liquid-glass-cta rounded-full px-6 text-white dark:text-[#051324]">
            <Link href="/opportunities">
              Browse Opportunities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold tabular-nums">
          {items.length} saved {items.length === 1 ? "opportunity" : "opportunities"}
        </Badge>
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Discover more
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {items.map((opp) => (
            <motion.div
              key={opp.id}
              layout={!prefersReducedMotion}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: "easeOut" }}
              className="h-full"
            >
              <OpportunityCard
                opportunity={opp}
                onBookmarkChange={handleBookmarkChange}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
