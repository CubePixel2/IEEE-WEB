import { NextResponse } from "next/server";
import { getPaymentPublicConfig } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getPaymentPublicConfig());
}
