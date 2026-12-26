"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/controls";

interface WhatsAppPanelProps {
  configured: boolean;
  optInCount: number;
  onDispatched?: () => void;
}

export function WhatsAppPanel({
  configured,
  optInCount,
  onDispatched,
}: WhatsAppPanelProps) {
  const [testNumber, setTestNumber] = React.useState("");
  const [mode, setMode] = React.useState<"text" | "template">("text");
  const [customMessage, setCustomMessage] = React.useState("");
  const [busy, setBusy] = React.useState<"dry" | "send" | null>(null);
  const [previewText, setPreviewText] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const handleDispatch = async (dryRun: boolean) => {
    setBusy(dryRun ? "dry" : "send");
    setStatusMessage(null);
    try {
      const res = await fetch("/api/notifications/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testNumber: testNumber.trim() || undefined,
          dryRun,
          mode,
          customMessage: customMessage.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || data?.errorMessage || "WhatsApp dispatch failed.");
      }

      if (data.previewText) {
        setPreviewText(data.previewText);
      }

      const msg =
        data.status === "dry_run"
          ? `Dry run ready for ${data.recipientCount} recipient(s). Preview shown below.`
          : data.status === "simulated"
          ? data.errorMessage || `Simulated for ${data.recipientCount} recipient(s).`
          : `Sent ${data.sentCount}/${data.recipientCount} WhatsApp message(s)${
              data.failedCount > 0 ? ` (${data.failedCount} failed)` : ""
            }.`;

      setStatusMessage(msg);
      toast.success(msg);
      if (!dryRun && onDispatched) onDispatched();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send WhatsApp notification.";
      setStatusMessage(msg);
      toast.error(msg);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="border-emerald-200/80 dark:border-emerald-800/50">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageCircle className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
              WhatsApp Notifications (Meta Cloud API)
            </CardTitle>
            <CardDescription>
              Broadcast verified opportunity digests to{" "}
              <strong className="text-foreground">{optInCount}</strong> opted-in subscriber(s) or test a single phone number.
            </CardDescription>
          </div>
          <Badge variant={configured ? "success" : "warning"}>
            {configured ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                Live API Connected
              </>
            ) : (
              <>
                <AlertCircle className="h-3 w-3" />
                Simulation Mode
              </>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="wa-test-number">Test Phone Number (optional)</Label>
            <Input
              id="wa-test-number"
              type="tel"
              placeholder="+919876543210 (leave blank for all opt-ins)"
              value={testNumber}
              onChange={(e) => setTestNumber(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wa-mode">Message Mode</Label>
            <select
              id="wa-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as "text" | "template")}
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="text">Text message (24h window / testing)</option>
              <option value="template">Approved Meta template (broadcasts)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="wa-custom-msg">Custom Message (optional)</Label>
          <Textarea
            id="wa-custom-msg"
            rows={3}
            placeholder="Leave blank to auto-format the latest verified opportunities with deadlines and links."
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleDispatch(true)}
            disabled={busy !== null}
          >
            {busy === "dry" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
            Preview / Simulate
          </Button>
          <Button
            type="button"
            onClick={() => void handleDispatch(false)}
            disabled={busy !== null}
            className="bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {testNumber.trim() ? "Send Test WhatsApp" : "Send WhatsApp Broadcast"}
          </Button>
        </div>

        {statusMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {previewText && (
          <div className="rounded-xl border border-border bg-muted/40 p-3.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Formatted WhatsApp Preview
            </p>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground">
              {previewText}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
