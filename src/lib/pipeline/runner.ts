import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, DataSource } from "@/types/database";
import { getSafeExternalUrl, normalizeUrl, simpleHash } from "@/lib/utils";
import { scrapeUrlWithFirecrawl } from "@/lib/pipeline/firecrawl";
import { analyzeWithGemini } from "@/lib/pipeline/gemini";
import { checkDuplicate } from "@/lib/pipeline/dedupe";

export interface RunPipelineOptions {
  supabase: SupabaseClient;
  triggerType: "manual" | "cron" | "single_url";
  sourceId?: string;
  singleUrl?: string;
  startedBy?: string | null;
}

export interface PipelineSourceOutcome {
  sourceId: string | null;
  url: string;
  status: "queued" | "error";
  provider?: "gemini" | "fallback";
  isDuplicate?: boolean;
  queueItemId?: string;
  error?: string;
  warning?: string;
}

export interface RunPipelineResult {
  runId: string | null;
  status: "completed" | "failed";
  sourcesScanned: number;
  itemsFound: number;
  itemsQueued: number;
  duplicatesFlagged: number;
  errorMessage: string | null;
  outcomes: PipelineSourceOutcome[];
}

interface PipelineTarget {
  sourceId: string | null;
  name: string;
  url: string;
  categoryId: string | null;
}

/**
 * Runs the human-in-the-loop AI collection pipeline.
 * Scrapes configured sources (or a single URL), summarizes & categorizes via Gemini
 * (or keyword fallback), flags duplicates, and ALWAYS inserts items into
 * `verification_queue` with status `'pending'`. Never auto-publishes.
 */
export async function runCollectionPipeline(
  options: RunPipelineOptions
): Promise<RunPipelineResult> {
  const { supabase, triggerType, sourceId, singleUrl, startedBy = null } = options;

  const { data: runRow, error: runInsertError } = await supabase
    .from("pipeline_runs")
    .insert({
      trigger_type: triggerType,
      status: "running",
      sources_scanned: 0,
      items_found: 0,
      items_queued: 0,
      duplicates_flagged: 0,
      started_by: startedBy,
    })
    .select("id")
    .single();

  if (runInsertError) {
    return {
      runId: null,
      status: "failed",
      sourcesScanned: 0,
      itemsFound: 0,
      itemsQueued: 0,
      duplicatesFlagged: 0,
      errorMessage: `Failed to initialize pipeline run: ${runInsertError.message}`,
      outcomes: [],
    };
  }

  const runId = runRow.id as string;
  const outcomes: PipelineSourceOutcome[] = [];
  const errors: string[] = [];

  let sourcesScanned = 0;
  let itemsFound = 0;
  let itemsQueued = 0;
  let duplicatesFlagged = 0;

  try {
    const { data: categoriesData } = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("display_order", { ascending: true });

    const categories = (categoriesData ?? []) as Pick<Category, "id" | "name" | "slug">[];
    const categoryBySlug = new Map(categories.map((cat) => [cat.slug, cat.id]));

    let targets: PipelineTarget[] = [];

    if (singleUrl) {
      const safe = getSafeExternalUrl(singleUrl);
      if (!safe) {
        throw new Error("Invalid singleUrl. Only http:// and https:// URLs are allowed.");
      }
      const parsed = new URL(safe);
      targets = [
        {
          sourceId: null,
          name: parsed.hostname,
          url: normalizeUrl(safe),
          categoryId: null,
        },
      ];
    } else {
      let query = supabase.from("data_sources").select("*").order("created_at", { ascending: true });
      if (sourceId) {
        query = query.eq("id", sourceId);
      } else {
        query = query.eq("is_active", true);
      }

      const { data: sourcesData, error: sourcesError } = await query;
      if (sourcesError) {
        throw new Error(`Failed to fetch data sources: ${sourcesError.message}`);
      }

      targets = ((sourcesData ?? []) as DataSource[]).map((src) => ({
        sourceId: src.id,
        name: src.name,
        url: src.url,
        categoryId: src.category_id,
      }));
    }

    for (const target of targets) {
      sourcesScanned += 1;

      if (target.sourceId) {
        await supabase
          .from("data_sources")
          .update({ last_status: "running" })
          .eq("id", target.sourceId);
      }

      const scrape = await scrapeUrlWithFirecrawl(target.url);
      if (!scrape.ok) {
        const errorMsg = scrape.error || "Unknown scraping failure.";
        errors.push(`${target.name}: ${errorMsg}`);

        if (target.sourceId) {
          await supabase
            .from("data_sources")
            .update({
              last_scraped_at: new Date().toISOString(),
              last_status: "error",
              last_error: errorMsg.slice(0, 500),
            })
            .eq("id", target.sourceId);
        }

        outcomes.push({
          sourceId: target.sourceId,
          url: target.url,
          status: "error",
          error: errorMsg,
        });
        continue;
      }

      itemsFound += 1;
      const normalizedSourceUrl = normalizeUrl(scrape.sourceUrl || target.url);
      const analysis = await analyzeWithGemini({
        title: scrape.title || target.name,
        content: scrape.markdown,
        sourceUrl: normalizedSourceUrl,
        categories,
      });

      const contentHash = simpleHash(
        `${analysis.title} ${normalizedSourceUrl} ${scrape.markdown.slice(0, 4000)}`
      );

      const dedupe = await checkDuplicate({
        supabase,
        sourceUrl: normalizedSourceUrl,
        title: analysis.title,
        contentHash,
      });

      if (dedupe.isDuplicate) {
        duplicatesFlagged += 1;
      }

      const suggestedCategoryId =
        categoryBySlug.get(analysis.categorySlug) ??
        target.categoryId ??
        categories[0]?.id ??
        null;

      const { data: queuedRow, error: queueError } = await supabase
        .from("verification_queue")
        .insert({
          data_source_id: target.sourceId,
          title: analysis.title,
          raw_content: scrape.markdown.slice(0, 20000),
          ai_summary: analysis.summary,
          source_url: normalizedSourceUrl,
          source_name: target.name,
          suggested_category_id: suggestedCategoryId,
          ai_confidence: analysis.confidence,
          ai_tags: analysis.tags,
          deadline: analysis.deadline,
          event_date: analysis.eventDate,
          location: analysis.location,
          organizer: analysis.organizer,
          content_hash: contentHash,
          is_duplicate: dedupe.isDuplicate,
          duplicate_of_id: dedupe.duplicateOfId,
          duplicate_reason: dedupe.reason,
          status: "pending",
        })
        .select("id")
        .single();

      if (queueError) {
        const msg = `Failed to queue item: ${queueError.message}`;
        errors.push(`${target.name}: ${msg}`);

        if (target.sourceId) {
          await supabase
            .from("data_sources")
            .update({
              last_scraped_at: new Date().toISOString(),
              last_status: "error",
              last_error: msg.slice(0, 500),
            })
            .eq("id", target.sourceId);
        }

        outcomes.push({
          sourceId: target.sourceId,
          url: target.url,
          status: "error",
          error: msg,
        });
        continue;
      }

      itemsQueued += 1;

      if (target.sourceId) {
        await supabase
          .from("data_sources")
          .update({
            last_scraped_at: new Date().toISOString(),
            last_status: "success",
            last_error: null,
          })
          .eq("id", target.sourceId);
      }

      outcomes.push({
        sourceId: target.sourceId,
        url: normalizedSourceUrl,
        status: "queued",
        provider: analysis.provider,
        isDuplicate: dedupe.isDuplicate,
        queueItemId: queuedRow.id as string,
        warning: analysis.warning,
      });
    }

    const finalStatus: "completed" | "failed" =
      sourcesScanned > 0 && itemsQueued === 0 && errors.length === sourcesScanned
        ? "failed"
        : "completed";
    const errorMessage = errors.length > 0 ? errors.join(" | ").slice(0, 2000) : null;

    await supabase
      .from("pipeline_runs")
      .update({
        status: finalStatus,
        sources_scanned: sourcesScanned,
        items_found: itemsFound,
        items_queued: itemsQueued,
        duplicates_flagged: duplicatesFlagged,
        error_message: errorMessage,
        completed_at: new Date().toISOString(),
      })
      .eq("id", runId);

    return {
      runId,
      status: finalStatus,
      sourcesScanned,
      itemsFound,
      itemsQueued,
      duplicatesFlagged,
      errorMessage,
      outcomes,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unexpected pipeline execution error.";

    await supabase
      .from("pipeline_runs")
      .update({
        status: "failed",
        sources_scanned: sourcesScanned,
        items_found: itemsFound,
        items_queued: itemsQueued,
        duplicates_flagged: duplicatesFlagged,
        error_message: errorMessage.slice(0, 2000),
        completed_at: new Date().toISOString(),
      })
      .eq("id", runId);

    return {
      runId,
      status: "failed",
      sourcesScanned,
      itemsFound,
      itemsQueued,
      duplicatesFlagged,
      errorMessage,
      outcomes,
    };
  }
}
