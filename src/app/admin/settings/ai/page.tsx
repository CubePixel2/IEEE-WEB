import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import { getInstinctSettings } from "@/lib/instinct/settings";
import { InstinctSettingsManager } from "@/components/admin/instinct-settings-manager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Instinct AI Settings — Admin",
};

export default async function AdminAiSettingsPage() {
  const settings = await getInstinctSettings();

  return (
    <RequireStaffLayout>
      <InstinctSettingsManager initialSettings={settings} />
    </RequireStaffLayout>
  );
}
