import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // All pages are dynamic or SSR-backed by Supabase; enable R2 incrementalCache
  // here if you later adopt ISR caching.
});
