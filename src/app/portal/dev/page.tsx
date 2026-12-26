import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Dev Panel is now a dedicated separate top-level route at /dev.
 */
export default function LegacyDevPortalRedirect() {
  redirect("/dev");
}
