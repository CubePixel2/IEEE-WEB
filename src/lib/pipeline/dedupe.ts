import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeUrl } from "@/lib/utils";

export interface DuplicateCheckInput {
  supabase: SupabaseClient;
  sourceUrl: string;
  title: string;
  contentHash: string;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  /** References public.opportunities(id) when matched against a published/saved opportunity. */
  duplicateOfId: string | null;
  reason: string | null;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "at",
  "by",
  "for",
  "from",
  "in",
  "is",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
  "your",
  "this",
  "that",
  "new",
  "call",
]);

const JACCARD_THRESHOLD = 0.68;

function tokenizeTitle(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenizeTitle(a);
  const setB = tokenizeTitle(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Checks both `opportunities` and `verification_queue` for duplicates by:
 * 1) normalized source_url
 * 2) content_hash
 * 3) Jaccard title token similarity >= 0.68
 *
 * Note: `duplicateOfId` is only populated when the match exists in `public.opportunities`
 * because `verification_queue.duplicate_of_id` has a foreign key to `public.opportunities(id)`.
 */
export async function checkDuplicate({
  supabase,
  sourceUrl,
  title,
  contentHash,
}: DuplicateCheckInput): Promise<DuplicateCheckResult> {
  const normalized = normalizeUrl(sourceUrl);

  const [
    { data: existingOpportunities },
    { data: existingQueue },
  ] = await Promise.all([
    supabase
      .from("opportunities")
      .select("id, title, source_url, content_hash")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("verification_queue")
      .select("id, opportunity_id, title, source_url, content_hash, status")
      .in("status", ["pending", "approved"])
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  // 1) Check opportunities first so duplicateOfId can link directly
  for (const opp of existingOpportunities ?? []) {
    if (opp.source_url && normalizeUrl(opp.source_url) === normalized) {
      return {
        isDuplicate: true,
        duplicateOfId: opp.id,
        reason: `Normalized source URL matches existing opportunity "${opp.title}".`,
      };
    }
    if (opp.content_hash && contentHash && opp.content_hash === contentHash) {
      return {
        isDuplicate: true,
        duplicateOfId: opp.id,
        reason: `Content hash matches existing opportunity "${opp.title}".`,
      };
    }
  }

  for (const opp of existingOpportunities ?? []) {
    const score = jaccardSimilarity(title, opp.title ?? "");
    if (score >= JACCARD_THRESHOLD) {
      return {
        isDuplicate: true,
        duplicateOfId: opp.id,
        reason: `Title similarity (${Math.round(score * 100)}%) matches existing opportunity "${opp.title}".`,
      };
    }
  }

  // 2) Check verification_queue
  for (const item of existingQueue ?? []) {
    const linkedOppId = item.opportunity_id ?? null;
    if (item.source_url && normalizeUrl(item.source_url) === normalized) {
      return {
        isDuplicate: true,
        duplicateOfId: linkedOppId,
        reason: `Normalized source URL already exists in verification queue ("${item.title}").`,
      };
    }
    if (item.content_hash && contentHash && item.content_hash === contentHash) {
      return {
        isDuplicate: true,
        duplicateOfId: linkedOppId,
        reason: `Content hash already exists in verification queue ("${item.title}").`,
      };
    }
  }

  for (const item of existingQueue ?? []) {
    const score = jaccardSimilarity(title, item.title ?? "");
    if (score >= JACCARD_THRESHOLD) {
      return {
        isDuplicate: true,
        duplicateOfId: item.opportunity_id ?? null,
        reason: `Title similarity (${Math.round(score * 100)}%) matches queued item "${item.title}".`,
      };
    }
  }

  return {
    isDuplicate: false,
    duplicateOfId: null,
    reason: null,
  };
}
