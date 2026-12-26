"use client";

import * as React from "react";
import { Mail, CheckCircle2, AlertCircle, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";

interface NewsletterFormProps {
  variant?: "default" | "compact";
  className?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterForm({ variant = "default", className }: NewsletterFormProps) {
  const formId = React.useId();
  const [email, setEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [college, setCollege] = React.useState("");
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [status, setStatus] = React.useState<{
    type: "success" | "info" | "error";
    message: string;
  } | null>(null);

  const isCompact = variant === "compact";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      const msg = "Please enter a valid email address (e.g., student@college.edu.in).";
      setStatus({ type: "error", message: msg });
      toast.error(msg);
      return;
    }

    const trimmedPhone = whatsappNumber.trim();
    if (whatsappOptIn && trimmedPhone && trimmedPhone.replace(/\D/g, "").length < 8) {
      const msg = "Please enter a valid WhatsApp phone number including country code.";
      setStatus({ type: "error", message: msg });
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          full_name: fullName.trim() || undefined,
          college: college.trim() || undefined,
          whatsapp_opt_in: whatsappOptIn,
          whatsapp_number: whatsappOptIn && trimmedPhone ? trimmedPhone : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg =
          data?.error ||
          (res.status === 409
            ? "You are already subscribed to the weekly IEEE Kerala Hub digest."
            : "Could not complete your subscription. Please try again.");
        setStatus({ type: res.status === 409 ? "info" : "error", message: msg });
        if (res.status === 409) {
          toast.info(msg);
        } else {
          toast.error(msg);
        }
        return;
      }

      const already = Boolean(data?.alreadySubscribed || data?.duplicate);
      const msg =
        data?.message ||
        (already
          ? "You're already on the list! We'll keep sending the weekly Monday digest."
          : "Subscribed! Welcome to the IEEE Kerala Hub weekly digest.");

      setStatus({ type: already ? "info" : "success", message: msg });
      if (already) {
        toast.info(msg);
      } else {
        toast.success(msg);
        setEmail("");
        setFullName("");
        setCollege("");
        setWhatsappOptIn(false);
        setWhatsappNumber("");
      }
    } catch {
      const msg = "Network error while subscribing. Please check your connection and retry.";
      setStatus({ type: "error", message: msg });
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("space-y-4", className)}>
      <div className={cn("grid gap-3.5", isCompact ? "grid-cols-1" : "sm:grid-cols-2")}>
        <div className={cn("space-y-1.5", !isCompact && "sm:col-span-2")}>
          <Label htmlFor={`${formId}-email`}>
            Email address <span className="text-destructive">*</span>
          </Label>
          <Input
            id={`${formId}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@college.edu.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            aria-invalid={status?.type === "error" && !EMAIL_RE.test(email.trim())}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${formId}-name`}>
            Full name <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${formId}-name`}
            name="full_name"
            type="text"
            autoComplete="name"
            placeholder="Ananya Menon"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${formId}-college`}>
            College / SB <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${formId}-college`}
            name="college"
            type="text"
            placeholder="CET Trivandrum, MEC Kochi…"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            disabled={submitting}
          />
        </div>
      </div>

      {/* WhatsApp upcoming opt-in */}
      <div className="rounded-xl border border-border bg-muted/45 p-3.5 space-y-2">
        <div className="flex items-center gap-2.5">
          <input
            id={`${formId}-whatsapp-opt`}
            type="checkbox"
            checked={whatsappOptIn}
            onChange={(e) => setWhatsappOptIn(e.target.checked)}
            disabled={submitting}
            className="h-4 w-4 shrink-0 rounded border-input accent-primary cursor-pointer"
          />
          <label
            htmlFor={`${formId}-whatsapp-opt`}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-foreground cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              WhatsApp alerts
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              Coming soon
            </span>
          </label>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Get notified when instant WhatsApp alerts launch for closing-soon scholarships and major IEEE Kerala calls.
        </p>

        {whatsappOptIn && (
          <div className="pt-1 space-y-1.5">
            <Label htmlFor={`${formId}-phone`} className="text-xs">
              WhatsApp number <span className="font-normal text-muted-foreground">(with country code)</span>
            </Label>
            <Input
              id={`${formId}-phone`}
              name="whatsapp_number"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              disabled={submitting}
            />
          </div>
        )}
      </div>

      {/* Inline feedback */}
      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm",
            status.type === "success" &&
              "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200",
            status.type === "info" &&
              "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-200",
            status.type === "error" &&
              "border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
          )}
        >
          {status.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      <Button type="submit" size={isCompact ? "default" : "lg"} className="w-full" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Subscribing…
          </>
        ) : (
          <>
            <Mail className="h-4 w-4" aria-hidden="true" />
            Join the Weekly Digest
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        One curated email every Monday morning. Zero spam—unsubscribe anytime with one click.
      </p>
    </form>
  );
}
