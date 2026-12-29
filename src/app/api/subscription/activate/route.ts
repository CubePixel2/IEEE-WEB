import { NextResponse } from "next/server";

/**
 * Legacy unverified activation endpoint disabled now that real payment
 * checkout (Razorpay & Direct UPI QR verification) is enforced.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Payment verification is required. Please use the Subscribe Now payment window to complete your purchase.",
    },
    { status: 402 }
  );
}
