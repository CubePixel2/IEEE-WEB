"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SubscriptionPlan } from "@/lib/subscription-plans";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";
import { Badge } from "@/components/ui/badge";

interface PaymentPublicConfig {
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  upiEnabled: boolean;
  upiId: string | null;
  upiPayeeName: string;
}

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface PaymentModalProps {
  plan: SubscriptionPlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  safeNext: string;
}

export function PaymentModal({
  plan,
  open,
  onOpenChange,
  safeNext,
}: PaymentModalProps) {
  const router = useRouter();
  const [config, setConfig] = React.useState<PaymentPublicConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = React.useState(false);
  const [method, setMethod] = React.useState<"razorpay" | "upi">("razorpay");

  // Razorpay state
  const [startingRazorpay, setStartingRazorpay] = React.useState(false);

  // Direct UPI QR state
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [utrNumber, setUtrNumber] = React.useState("");
  const [payerNote, setPayerNote] = React.useState("");
  const [submittingUpi, setSubmittingUpi] = React.useState(false);
  const [upiSubmitted, setUpiSubmitted] = React.useState(false);
  const [copiedUpi, setCopiedUpi] = React.useState(false);

  // Fetch public payment availability when modal opens
  React.useEffect(() => {
    if (!open || !plan) return;
    let active = true;
    setLoadingConfig(true);
    setUpiSubmitted(false);
    setUtrNumber("");
    setPayerNote("");

    fetch("/api/payments/config", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PaymentPublicConfig | null) => {
        if (!active || !data) return;
        setConfig(data);
        if (data.razorpayEnabled) {
          setMethod("razorpay");
        } else if (data.upiEnabled) {
          setMethod("upi");
        } else {
          setMethod("razorpay");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    return () => {
      active = false;
    };
  }, [open, plan]);

  const upiUri = React.useMemo(() => {
    if (!plan || !config?.upiId) return "";
    const params = new URLSearchParams({
      pa: config.upiId,
      pn: config.upiPayeeName || "IEEE Kerala Hub",
      am: String(plan.priceInr),
      cu: "INR",
      tn: `IEEE Kerala Hub ${plan.name}`,
    });
    return `upi://pay?${params.toString()}`;
  }, [plan, config]);

  // Generate crisp QR code data URL for Direct UPI payment
  React.useEffect(() => {
    if (!open || method !== "upi" || !upiUri) {
      setQrDataUrl(null);
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: {
        dark: "#0b1628",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, method, upiUri]);

  if (!plan) return null;

  const handleRazorpayPay = async () => {
    setStartingRazorpay(true);
    try {
      const orderRes = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        throw new Error(orderData?.error || "Unable to start online checkout.");
      }

      if (orderData.alreadyFree) {
        toast.success(orderData.message || "Your account already has complimentary access.");
        onOpenChange(false);
        router.refresh();
        router.push(safeNext);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Could not load payment window. Check your connection or try Direct UPI QR.");
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || "INR",
        name: "IEEE Kerala Hub",
        description: `${plan.name} (${plan.intervalLabel})`,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: { color: "#00629B" },
        modal: {
          ondismiss: () => {
            setStartingRazorpay(false);
          },
        },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              throw new Error(verifyData?.error || "Payment verification failed.");
            }
            toast.success(verifyData?.message || `${plan.name} unlocked!`);
            onOpenChange(false);
            router.refresh();
            router.push(safeNext);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not verify payment.");
          } finally {
            setStartingRazorpay(false);
          }
        },
      });

      rzp.on("payment.failed", (failure) => {
        toast.error(failure?.error?.description || "Payment was not completed.");
        setStartingRazorpay(false);
      });

      // Close our backdrop dialog right before opening Razorpay's modal so they never fight for focus
      onOpenChange(false);
      rzp.open();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed.");
      setStartingRazorpay(false);
    }
  };

  const handleCopyUpi = async () => {
    if (!config?.upiId) return;
    try {
      await navigator.clipboard.writeText(config.upiId);
      setCopiedUpi(true);
      toast.success("UPI ID copied");
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      toast.error("Could not copy UPI ID");
    }
  };

  const handleUpiSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = utrNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,24}$/.test(cleaned)) {
      toast.error("Please enter a valid 8–24 character UTR / Transaction Reference ID.");
      return;
    }

    setSubmittingUpi(true);
    try {
      const res = await fetch("/api/payments/upi/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          utrNumber: cleaned,
          payerNote: payerNote.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not submit payment reference.");
      }
      setUpiSubmitted(true);
      toast.success("Payment reference submitted for verification!");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmittingUpi(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle className="font-display text-xl">Complete Payment</DialogTitle>
            <Badge variant="outline" className="border-primary/30 text-primary tabular-nums">
              ₹{plan.priceInr}
            </Badge>
          </div>
          <DialogDescription>
            {plan.name} · {plan.intervalLabel} — pay securely via UPI, Cards, or NetBanking.
          </DialogDescription>
        </DialogHeader>

        {/* Plan summary strip */}
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-sm font-bold text-foreground">{plan.name}</p>
            <p className="text-xs text-muted-foreground">
              {plan.durationDays} days of unrestricted full access
            </p>
          </div>
          <p className="font-display text-2xl font-extrabold text-foreground tabular-nums">
            ₹{plan.priceInr}
          </p>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => setMethod("razorpay")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
              method === "razorpay"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CreditCard className="h-3.5 w-3.5" />
            Instant Checkout
          </button>
          <button
            type="button"
            onClick={() => setMethod("upi")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
              method === "upi"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <QrCode className="h-3.5 w-3.5" />
            Direct UPI QR
          </button>
        </div>

        {loadingConfig ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Loading payment options…
          </div>
        ) : method === "razorpay" ? (
          <div className="space-y-4">
            {config?.razorpayEnabled ? (
              <>
                <div className="space-y-2 rounded-xl border border-border bg-card/70 p-4 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground text-sm">
                    Razorpay Secure Checkout
                  </p>
                  <p className="leading-relaxed">
                    Supports Google Pay, PhonePe, Paytm, BHIM UPI, Debit/Credit Cards, and
                    NetBanking. Access unlocks <strong>immediately</strong> after payment.
                  </p>
                </div>
                <Button
                  type="button"
                  size="lg"
                  className="liquid-glass-cta w-full h-11 text-white dark:text-[#051324]"
                  disabled={startingRazorpay}
                  onClick={() => void handleRazorpayPay()}
                >
                  {startingRazorpay ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening Checkout…
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Pay ₹{plan.priceInr} Now
                    </>
                  )}
                </Button>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center space-y-2">
                <CreditCard className="mx-auto h-7 w-7 text-muted-foreground/60" />
                <p className="text-sm font-semibold text-foreground">
                  Instant card checkout is coming soon
                </p>
                <p className="text-xs text-muted-foreground">
                  {config?.upiEnabled
                    ? "Use the Direct UPI QR tab to pay immediately with 0% extra fee."
                    : "Online payment setup is being finalized by the team. Please check back shortly."}
                </p>
                {config?.upiEnabled && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setMethod("upi")}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Pay with Direct UPI QR
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : upiSubmitted ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-center space-y-3 dark:border-emerald-800/60 dark:bg-emerald-950/40">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-base font-bold text-foreground">
              Payment Submitted for Verification
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              We received your UTR reference for <strong>{plan.name} (₹{plan.priceInr})</strong>.
              Our team will confirm the transfer and unlock your account shortly.
            </p>
            <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        ) : config?.upiEnabled && config.upiId ? (
          <div className="space-y-4">
            {/* QR + UPI ID card */}
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card/80 p-4 text-center">
              <div className="rounded-2xl border border-border bg-white p-2.5 shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR code to pay ₹${plan.priceInr} for ${plan.name}`}
                    className="h-44 w-44 rounded-lg"
                  />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Scan with GPay, PhonePe, Paytm, or any UPI app
                </p>
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {config.upiId}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUpi()}
                    aria-label="Copy UPI ID"
                    className="text-primary hover:opacity-80 cursor-pointer"
                  >
                    {copiedUpi ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                <a href={upiUri}>
                  <Smartphone className="h-3.5 w-3.5" />
                  Open UPI App (₹{plan.priceInr})
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              </Button>
            </div>

            {/* UTR submission form */}
            <form onSubmit={handleUpiSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="upi-utr-input">
                  UTR / Transaction Reference ID <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="upi-utr-input"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. 436198204512"
                  maxLength={24}
                  disabled={submittingUpi}
                  className="font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Found in your UPI app&apos;s payment receipt right after transferring ₹
                  {plan.priceInr}.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="upi-note-input">
                  Note <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="upi-note-input"
                  value={payerNote}
                  onChange={(e) => setPayerNote(e.target.value)}
                  placeholder="Sender name or UPI app used"
                  maxLength={120}
                  disabled={submittingUpi}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-11"
                disabled={submittingUpi}
              >
                {submittingUpi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Reference…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Submit Payment for Verification
                  </>
                )}
              </Button>
            </form>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center space-y-2">
            <QrCode className="mx-auto h-7 w-7 text-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">
              Direct UPI QR is being set up
            </p>
            <p className="text-xs text-muted-foreground">
              Our team is configuring the receiving UPI account. Please try again shortly.
            </p>
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          Payments are verified server-side before unlocking your subscription.
        </p>
      </DialogContent>
    </Dialog>
  );
}
