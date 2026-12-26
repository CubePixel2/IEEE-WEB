"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Bell, Calendar, Pin } from "lucide-react";
import { ROLE_DEFINITIONS } from "@/lib/rbac";
import { cn, formatDate, getSafeExternalUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { RoleAnnouncement } from "@/types/database";

interface AnnouncementsFeedProps {
  items: RoleAnnouncement[];
  emptyMessage?: string;
}

export function AnnouncementsFeed({
  items,
  emptyMessage = "No announcements posted for this tier yet.",
}: AnnouncementsFeedProps) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-2">
          <Bell className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">{emptyMessage}</p>
          <p className="text-xs text-muted-foreground">
            Check back soon for briefings and curated updates from the IEEE Kerala Hub team.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item, idx) => {
        const roleDef = ROLE_DEFINITIONS[item.min_role];
        const rawUrl = item.action_url?.trim();
        const isInternal = rawUrl ? rawUrl.startsWith("/") : false;
        const safeUrl = isInternal ? rawUrl! : getSafeExternalUrl(rawUrl);

        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.05, 0.25) }}
          >
            <Card
              className={cn(
                "h-full transition-shadow hover:shadow-md",
                item.is_pinned && "border-primary/40 bg-primary/[0.02]"
              )}
            >
              <CardContent className="p-5 flex h-full flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {item.is_pinned && (
                    <Badge variant="default" className="text-[11px]">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-[11px]">
                    {item.tag}
                  </Badge>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      roleDef.badgeClass
                    )}
                  >
                    {roleDef.shortLabel}+
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                    <Calendar className="h-3 w-3" />
                    {formatDate(item.created_at)}
                  </span>
                </div>

                <div className="space-y-1.5 flex-1">
                  <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {item.body}
                  </p>
                </div>

                {safeUrl && (
                  <div className="pt-1">
                    {isInternal ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={safeUrl}>
                          {item.action_label || "Open link"}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild variant="outline" size="sm">
                        <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                          {item.action_label || "View resource"}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
