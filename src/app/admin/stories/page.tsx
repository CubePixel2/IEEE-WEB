import type { Metadata } from "next";
import { getStaffSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SuccessStory } from "@/types/database";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { StoriesManager } from "@/components/admin/stories-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Success Stories — Admin",
};

export default async function AdminStoriesPage() {
  const session = await getStaffSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("success_stories")
    .select("*")
    .order("is_featured", { ascending: false })
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  return (
    <RequireStaffLayout>
      <StoriesManager initialStories={(data ?? []) as SuccessStory[]} />
    </RequireStaffLayout>
  );
}
