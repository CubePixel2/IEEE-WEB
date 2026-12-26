import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const subscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  full_name: z.string().trim().max(120).optional(),
  fullName: z.string().trim().max(120).optional(),
  college: z.string().trim().max(180).optional(),
  whatsapp_number: z.string().trim().max(24).nullable().optional(),
  whatsappNumber: z.string().trim().max(24).nullable().optional(),
  whatsapp_opt_in: z.boolean().optional(),
  whatsappOptIn: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = subscribeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subscription details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const fullName = parsed.data.full_name ?? parsed.data.fullName ?? "";
    const college = parsed.data.college ?? "";
    const whatsappRaw = parsed.data.whatsapp_number ?? parsed.data.whatsappNumber ?? null;
    const whatsappNumber = whatsappRaw && whatsappRaw.length > 0 ? whatsappRaw : null;
    const whatsappOptIn = Boolean(
      parsed.data.whatsapp_opt_in ?? parsed.data.whatsappOptIn ?? false
    );

    const supabase = await createClient();

    // Insert without .select() so anon callers never read subscriber rows or tokens.
    const { error } = await supabase.from("subscribers").insert({
      email,
      full_name: fullName,
      college,
      is_active: true,
      whatsapp_number: whatsappNumber,
      whatsapp_opt_in: whatsappOptIn && Boolean(whatsappNumber),
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This email is already subscribed to the weekly IEEE Kerala digest." },
          { status: 409 }
        );
      }
      console.error("Subscribe insert error:", error.message);
      return NextResponse.json(
        { error: "Could not complete subscription right now. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: "Subscribed! You'll receive our verified weekly IEEE Kerala digest.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/subscribe error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
