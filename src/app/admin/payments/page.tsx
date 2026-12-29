import type { Metadata } from "next";
import { getAdminSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { RequireStaffLayout } from "@/components/admin/require-staff-layout";
import {
  PaymentsManager,
  type PaymentRecord,
} from "@/components/admin/payments-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payments & Approvals",
};

export default async function AdminPaymentsPage() {
  const session = await getAdminSession();
  if (!session) {
    return <RequireStaffLayout>{null}</RequireStaffLayout>;
  }

  const adminClient = createAdminClient();
  let items: PaymentRecord[] = [];
  if (adminClient) {
    const { data } = await adminClient
      .from("payments")
      .select(
        "id, user_id, plan_id, amount_inr, method, status, razorpay_order_id, razorpay_payment_id, utr_number, payer_note, created_at, users:user_id(full_name, email, college, ieee_member_id)"
      )
      .order("created_at", { ascending: false })
      .limit(100);
    items = (data ?? []) as unknown as PaymentRecord[];
  }

  return (
    <RequireStaffLayout>
      <PaymentsManager initialItems={items} />
    </RequireStaffLayout>
  );
}
