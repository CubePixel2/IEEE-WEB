"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

interface BookmarksContextValue {
  authenticated: boolean;
  ready: boolean;
  bookmarkedIds: Set<string>;
  isBookmarked: (opportunityId: string) => boolean;
  toggleBookmark: (opportunityId: string, title?: string) => Promise<boolean>;
}

const BookmarksContext = React.createContext<BookmarksContextValue>({
  authenticated: false,
  ready: false,
  bookmarkedIds: new Set<string>(),
  isBookmarked: () => false,
  toggleBookmark: async () => false,
});

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authenticated, setAuthenticated] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [bookmarkedIds, setBookmarkedIds] = React.useState<Set<string>>(() => new Set());

  const loadBookmarks = React.useCallback(async () => {
    try {
      const res = await fetch("/api/bookmarks?ids=true", { cache: "no-store" });
      if (!res.ok) {
        setAuthenticated(false);
        setBookmarkedIds(new Set());
        return;
      }
      const data = await res.json().catch(() => ({}));
      setAuthenticated(Boolean(data.authenticated));
      setBookmarkedIds(
        new Set(Array.isArray(data.ids) ? (data.ids as string[]) : [])
      );
    } catch {
      // Non-blocking
    } finally {
      setReady(true);
    }
  }, []);

  React.useEffect(() => {
    void loadBookmarks();

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setAuthenticated(false);
        setBookmarkedIds(new Set());
        setReady(true);
      } else {
        void loadBookmarks();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadBookmarks]);

  const isBookmarked = React.useCallback(
    (opportunityId: string) => bookmarkedIds.has(opportunityId),
    [bookmarkedIds]
  );

  const toggleBookmark = React.useCallback(
    async (opportunityId: string, title?: string): Promise<boolean> => {
      if (!authenticated) {
        toast.info("Sign in to save opportunities", {
          description: "Keep track of deadlines and access them anytime in Saved.",
          action: {
            label: "Sign In",
            onClick: () => {
              router.push(`/login?next=${encodeURIComponent(pathname || "/opportunities")}`);
            },
          },
        });
        return false;
      }

      const wasSaved = bookmarkedIds.has(opportunityId);
      const nextSaved = !wasSaved;

      // Optimistic update
      setBookmarkedIds((prev) => {
        const copy = new Set(prev);
        if (nextSaved) copy.add(opportunityId);
        else copy.delete(opportunityId);
        return copy;
      });

      try {
        const res = await fetch("/api/bookmarks", {
          method: nextSaved ? "POST" : "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ opportunityId }),
        });

        if (res.status === 401) {
          // Roll back & prompt sign-in
          setAuthenticated(false);
          setBookmarkedIds(new Set());
          router.push(`/login?next=${encodeURIComponent(pathname || "/opportunities")}`);
          return false;
        }

        if (!res.ok) {
          throw new Error("Bookmark request failed.");
        }

        if (nextSaved) {
          toast.success("Saved to bookmarks", {
            description: title ? title.slice(0, 60) : undefined,
            action: {
              label: "View Saved",
              onClick: () => router.push("/saved"),
            },
          });
        } else {
          toast.success("Removed from saved");
        }
        return nextSaved;
      } catch {
        // Roll back on network/server failure
        setBookmarkedIds((prev) => {
          const copy = new Set(prev);
          if (wasSaved) copy.add(opportunityId);
          else copy.delete(opportunityId);
          return copy;
        });
        toast.error("Could not update bookmark. Please try again.");
        return wasSaved;
      }
    },
    [authenticated, bookmarkedIds, pathname, router]
  );

  const value = React.useMemo(
    () => ({
      authenticated,
      ready,
      bookmarkedIds,
      isBookmarked,
      toggleBookmark,
    }),
    [authenticated, ready, bookmarkedIds, isBookmarked, toggleBookmark]
  );

  return (
    <BookmarksContext.Provider value={value}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  return React.useContext(BookmarksContext);
}
