import { getSafeExternalUrl, normalizeUrl } from "@/lib/utils";

export interface FirecrawlScrapeResult {
  title: string;
  markdown: string;
  description: string;
  sourceUrl: string;
  ok: boolean;
  error?: string;
  simulated?: boolean;
}

interface FirecrawlApiResponse {
  success?: boolean;
  error?: string;
  data?: {
    markdown?: string;
    metadata?: {
      title?: string;
      ogTitle?: string;
      description?: string;
      ogDescription?: string;
      sourceURL?: string;
      statusCode?: number;
    };
  };
}

const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v1/scrape";
const SCRAPE_TIMEOUT_MS = 25000;

/**
 * Scrapes a single public URL into clean markdown using the Firecrawl REST API.
 * Uses standard Web fetch so it runs cleanly on both Node.js and Cloudflare Workers.
 */
export async function scrapeUrlWithFirecrawl(url: string): Promise<FirecrawlScrapeResult> {
  const safeUrl = getSafeExternalUrl(url);
  if (!safeUrl) {
    return {
      title: "",
      markdown: "",
      description: "",
      sourceUrl: url,
      ok: false,
      error: "Invalid URL. Only http:// and https:// URLs are supported.",
    };
  }

  const normalized = normalizeUrl(safeUrl);
  const apiKey = process.env.FIRECRAWL_API_KEY?.trim();

  if (!apiKey) {
    return {
      title: "",
      markdown: "",
      description: "",
      sourceUrl: normalized,
      ok: false,
      simulated: true,
      error:
        "FIRECRAWL_API_KEY is not configured. Add it to your server environment variables to enable live scraping.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SCRAPE_TIMEOUT_MS);

  try {
    const response = await fetch(FIRECRAWL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: normalized,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => null)) as FirecrawlApiResponse | null;

    if (!response.ok || !payload?.success) {
      const message =
        payload?.error || `Firecrawl request failed with status ${response.status}.`;
      return {
        title: "",
        markdown: "",
        description: "",
        sourceUrl: normalized,
        ok: false,
        error: message,
      };
    }

    const data = payload.data;
    const metadata = data?.metadata ?? {};
    const markdown = (data?.markdown ?? "").trim();
    const title = (metadata.title || metadata.ogTitle || "").trim();
    const description = (metadata.description || metadata.ogDescription || "").trim();
    const resolvedUrl = metadata.sourceURL
      ? normalizeUrl(getSafeExternalUrl(metadata.sourceURL) ?? normalized)
      : normalized;

    if (!markdown && !description) {
      return {
        title,
        markdown: "",
        description: "",
        sourceUrl: resolvedUrl,
        ok: false,
        error: "Firecrawl returned empty content for this URL.",
      };
    }

    return {
      title,
      markdown: markdown || description,
      description,
      sourceUrl: resolvedUrl,
      ok: true,
    };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    return {
      title: "",
      markdown: "",
      description: "",
      sourceUrl: normalized,
      ok: false,
      error: isAbort
        ? `Firecrawl scrape timed out after ${SCRAPE_TIMEOUT_MS / 1000}s.`
        : error instanceof Error
          ? error.message
          : "Unexpected error while calling Firecrawl API.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
