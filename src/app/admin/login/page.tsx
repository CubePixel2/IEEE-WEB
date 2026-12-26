import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface LegacyAdminLoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

/**
 * Single common login policy: redirect /admin/login to the unified /login page.
 */
export default async function LegacyAdminLoginPage({ searchParams }: LegacyAdminLoginPageProps) {
  const { next, error } = await searchParams;
  const params = new URLSearchParams();
  params.set("next", next && next.startsWith("/") ? next : "/admin");
  if (error) params.set("error", error);
  redirect(`/login?${params.toString()}`);
}
