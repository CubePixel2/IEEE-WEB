import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_INSTINCT_SETTINGS,
  normalizeInstinctSettings,
  type InstinctSettings,
} from "@/lib/instinct/config";

export async function getInstinctSettings(): Promise<InstinctSettings> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "instinct_ai")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_INSTINCT_SETTINGS;
    }

    return normalizeInstinctSettings(data.value);
  } catch {
    return DEFAULT_INSTINCT_SETTINGS;
  }
}
