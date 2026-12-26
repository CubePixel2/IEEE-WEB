import { z } from "zod";
import type { Category } from "@/types/database";

export const ALLOWED_CATEGORY_SLUGS = [
  "ieee-pes-updates",
  "emerging-tech-news",
  "scholarships",
  "tech-events-fests-workshops",
] as const;

export type AllowedCategorySlug = (typeof ALLOWED_CATEGORY_SLUGS)[number];

export interface GeminiAnalysisInput {
  title: string;
  content: string;
  sourceUrl: string;
  categories: Pick<Category, "id" | "name" | "slug">[];
}

export interface GeminiAnalysisResult {
  title: string;
  summary: string;
  categorySlug: AllowedCategorySlug;
  confidence: number;
  tags: string[];
  deadline: string | null;
  eventDate: string | null;
  location: string | null;
  organizer: string | null;
  provider: "gemini" | "fallback";
  warning?: string;
}

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .catch(null);

const geminiOutputSchema = z.object({
  title: z.string().min(1).max(220),
  summary: z.string().min(1).max(1200),
  categorySlug: z.enum(ALLOWED_CATEGORY_SLUGS),
  confidence: z.number().min(0).max(1).catch(0.75),
  tags: z.array(z.string().min(1).max(32)).max(4).catch([]),
  deadline: isoDateSchema.optional().default(null),
  eventDate: isoDateSchema.optional().default(null),
  location: z.string().max(160).nullable().optional().default(null),
  organizer: z.string().max(160).nullable().optional().default(null),
});

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

const CATEGORY_KEYWORDS: Record<AllowedCategorySlug, string[]> = {
  scholarships: [
    "scholarship",
    "fellowship",
    "grant",
    "stipend",
    "funding",
    "financial aid",
    "bursary",
    "award",
    "tuition",
    "internship stipend",
    "research grant",
  ],
  "tech-events-fests-workshops": [
    "workshop",
    "hackathon",
    "techfest",
    "tech fest",
    "conference",
    "symposium",
    "bootcamp",
    "webinar",
    "seminar",
    "register now",
    "registration",
    "summit",
    "competition",
    "ideathon",
  ],
  "ieee-pes-updates": [
    "ieee",
    "pes",
    "power & energy",
    "power and energy",
    "smart grid",
    "kerala section",
    "student branch",
    "renewable",
    "ieee kerala",
    "ieee india",
    "chapter",
    "call for papers",
    "voltage",
    "microgrid",
  ],
  "emerging-tech-news": [
    "ai",
    "artificial intelligence",
    "quantum",
    "machine learning",
    "semiconductor",
    "chip",
    "llm",
    "robotics",
    "blockchain",
    "6g",
    "breakthrough",
    "researchers",
    "launch",
    "open-source",
    "compute",
  ],
};

function cleanText(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[*_>`~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFirstIsoDate(text: string): string | null {
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  return isoMatch ? isoMatch[1] : null;
}

function extractTitleFromContent(title: string, content: string, sourceUrl: string): string {
  const cleaned = title.replace(/\s+/g, " ").trim();
  if (cleaned.length >= 4) return cleaned.slice(0, 200);

  const headingMatch = content.match(/^#{1,3}\s+(.+)$/m);
  if (headingMatch?.[1]) {
    return cleanText(headingMatch[1]).slice(0, 200);
  }

  try {
    const parsed = new URL(sourceUrl);
    const segment = parsed.pathname.split("/").filter(Boolean).pop();
    if (segment) {
      return segment
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .slice(0, 200);
    }
    return parsed.hostname;
  } catch {
    return "Untitled Opportunity";
  }
}

function buildFallbackSummary(title: string, content: string): string {
  const cleaned = cleanText(content);
  if (!cleaned) {
    return `${title}. Open the source link for full details, eligibility, and updates.`;
  }

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && s.length <= 280);

  if (sentences.length >= 2) {
    return sentences.slice(0, 3).join(" ").slice(0, 600);
  }
  return cleaned.slice(0, 360) + (cleaned.length > 360 ? "..." : "");
}

function runFallbackAnalysis(
  input: GeminiAnalysisInput,
  warning?: string
): GeminiAnalysisResult {
  const resolvedTitle = extractTitleFromContent(input.title, input.content, input.sourceUrl);
  const haystack = `${resolvedTitle} ${input.sourceUrl} ${input.content.slice(0, 4000)}`.toLowerCase();

  let bestSlug: AllowedCategorySlug = "emerging-tech-news";
  let bestScore = 0;

  for (const slug of ALLOWED_CATEGORY_SLUGS) {
    const keywords = CATEGORY_KEYWORDS[slug];
    let score = 0;
    for (const kw of keywords) {
      if (haystack.includes(kw)) {
        score += kw.includes(" ") ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestSlug = slug;
    }
  }

  // Prefer matching keywords as concise tags (up to 4)
  const matchedTags: string[] = [];
  for (const kw of CATEGORY_KEYWORDS[bestSlug]) {
    if (haystack.includes(kw) && !matchedTags.includes(kw)) {
      matchedTags.push(kw.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 24));
    }
    if (matchedTags.length >= 4) break;
  }

  let organizer: string | null = null;
  if (haystack.includes("ieee kerala")) organizer = "IEEE Kerala Section";
  else if (haystack.includes("ieee pes")) organizer = "IEEE Power & Energy Society";
  else if (haystack.includes("ieee")) organizer = "IEEE";

  const dateHint = extractFirstIsoDate(input.content);
  const confidence = bestScore > 0 ? Math.min(0.68, 0.35 + bestScore * 0.06) : 0.3;

  return {
    title: resolvedTitle,
    summary: buildFallbackSummary(resolvedTitle, input.content),
    categorySlug: bestSlug,
    confidence: Number(confidence.toFixed(2)),
    tags: matchedTags,
    deadline: bestSlug === "scholarships" ? dateHint : null,
    eventDate: bestSlug === "tech-events-fests-workshops" ? dateHint : null,
    location: haystack.includes("kerala") ? "Kerala, India" : null,
    organizer,
    provider: "fallback",
    warning,
  };
}

/**
 * Analyzes scraped webpage content using the Gemini REST API to produce structured
 * student-friendly metadata and category assignment. Gracefully falls back to a
 * deterministic keyword categorizer when GEMINI_API_KEY is missing or unavailable.
 */
export async function analyzeWithGemini(
  input: GeminiAnalysisInput
): Promise<GeminiAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  if (!apiKey) {
    return runFallbackAnalysis(
      input,
      "GEMINI_API_KEY is not configured; used deterministic keyword fallback."
    );
  }

  const categoryDescriptions = input.categories.length
    ? input.categories.map((c) => `- ${c.slug}: ${c.name}`).join("\n")
    : ALLOWED_CATEGORY_SLUGS.map((slug) => `- ${slug}`).join("\n");

  const truncatedContent = input.content.slice(0, 14000);
  const prompt = [
    "You are a careful editorial assistant for the IEEE Kerala Opportunity & Information Hub for engineering students.",
    "Extract structured metadata from the scraped web page below and return ONLY valid JSON matching the requested schema.",
    "",
    "Rules:",
    "- Write a crisp, factual, student-friendly summary of 2 to 3 sentences (no hype, no markdown).",
    "- Pick categorySlug strictly from the 4 allowed values:",
    categoryDescriptions,
    "- Include up to 4 short tags (1-3 words each).",
    "- Use YYYY-MM-DD for deadline and eventDate ONLY if explicitly stated in the text; otherwise use null.",
    "- Set location and organizer to null if not clearly mentioned.",
    "- confidence is your certainty (0.0 to 1.0) that this item is relevant and accurately categorized.",
    "",
    `Source URL: ${input.sourceUrl}`,
    `Page Title Hint: ${input.title || "None"}`,
    "Content:",
    truncatedContent,
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            required: ["title", "summary", "categorySlug", "confidence", "tags"],
            properties: {
              title: { type: "STRING" },
              summary: { type: "STRING" },
              categorySlug: {
                type: "STRING",
                enum: [...ALLOWED_CATEGORY_SLUGS],
              },
              confidence: { type: "NUMBER" },
              tags: {
                type: "ARRAY",
                items: { type: "STRING" },
              },
              deadline: { type: "STRING", nullable: true },
              eventDate: { type: "STRING", nullable: true },
              location: { type: "STRING", nullable: true },
              organizer: { type: "STRING", nullable: true },
            },
          },
        },
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as GeminiApiResponse | null;
    if (!response.ok) {
      return runFallbackAnalysis(
        input,
        data?.error?.message || `Gemini API failed with status ${response.status}; used fallback.`
      );
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return runFallbackAnalysis(input, "Gemini returned an empty response; used fallback.");
    }

    const jsonStart = rawText.indexOf("{");
    const jsonEnd = rawText.lastIndexOf("}");
    const jsonString = jsonStart >= 0 && jsonEnd >= jsonStart ? rawText.slice(jsonStart, jsonEnd + 1) : rawText;

    const parsedJson = JSON.parse(jsonString);
    const validated = geminiOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return runFallbackAnalysis(input, "Gemini output failed schema validation; used fallback.");
    }

    const value = validated.data;
    return {
      title: value.title.trim(),
      summary: value.summary.trim(),
      categorySlug: value.categorySlug,
      confidence: Number(value.confidence.toFixed(3)),
      tags: value.tags.map((t) => t.trim()).filter(Boolean).slice(0, 4),
      deadline: value.deadline ?? null,
      eventDate: value.eventDate ?? null,
      location: value.location?.trim() || null,
      organizer: value.organizer?.trim() || null,
      provider: "gemini",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gemini API request error";
    return runFallbackAnalysis(input, `${message}; used fallback.`);
  } finally {
    clearTimeout(timeout);
  }
}
