"use client";

/**
 * Drop-in InstinctAgent adapter matching the official instinct.build React API:
 *
 *   <InstinctAgent
 *     publishableKey="ist_pk_..."
 *     agent="default"
 *     placeholder="Ask anything…"
 *     welcome={{ title: "How can I help?", starters: ["..."] }}
 *   />
 *
 * NOTE: `@instinct-build/react` returned 404 on the public npm registry at build time
 * (private / console-gated package from https://instinct.build/login).
 * Once you obtain access and run `npm install @instinct-build/react`, replace the
 * fallback body below with:
 *
 *   import { InstinctAgent } from "@instinct-build/react";
 *   return <InstinctAgent {...props} />;
 *
 * Until then, this adapter provides a full, working, role-aware assistant UI backed
 * by `/api/ai/chat` (live Supabase opportunities, RLS-gated announcements, and Gemini
 * when GEMINI_API_KEY is set).
 */

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Bot,
  Loader2,
  Send,
  Sparkles,
  User,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { isConfiguredPublishableKey } from "@/lib/instinct/config";

export interface InstinctAgentWelcome {
  title: string;
  starters?: string[];
}

export interface InstinctAgentProps {
  publishableKey: string;
  agent?: string;
  placeholder?: string;
  welcome?: InstinctAgentWelcome;
  className?: string;
  compact?: boolean;
  roleBadge?: React.ReactNode;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
}

function renderFormattedText(content: string) {
  const lines = content.split("\n");
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;

    const isBullet = trimmed.startsWith("- ");
    const displayLine = isBullet ? trimmed.slice(2) : line;

    // Extract inline markdown bold & internal /opportunities/... links safely
    const segments = displayLine.split(/(\*\*[^*]+\*\*|\/(?:opportunities|admin|portal|category|newsletter|ai-assistant)[a-zA-Z0-9/_-]*|`[^`]+`)/g);
    const rendered = segments.map((seg, idx) => {
      if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-foreground">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith("`") && seg.endsWith("`") && seg.length > 2) {
        return (
          <code
            key={idx}
            className="rounded bg-muted px-1 py-0.5 text-[11px] font-mono text-foreground"
          >
            {seg.slice(1, -1)}
          </code>
        );
      }
      if (
        seg.startsWith("/opportunities") ||
        seg.startsWith("/admin") ||
        seg.startsWith("/portal") ||
        seg.startsWith("/category") ||
        seg.startsWith("/newsletter") ||
        seg.startsWith("/ai-assistant")
      ) {
        return (
          <Link
            key={idx}
            href={seg}
            className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-2 hover:underline"
          >
            {seg}
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        );
      }
      return <React.Fragment key={idx}>{seg}</React.Fragment>;
    });

    if (isBullet) {
      return (
        <div key={i} className="flex gap-1.5 pl-1">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
          <div className="min-w-0 flex-1 leading-relaxed">{rendered}</div>
        </div>
      );
    }

    return (
      <p key={i} className="leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export function InstinctAgent({
  publishableKey,
  agent = "default",
  placeholder = "Ask anything…",
  welcome,
  className,
  compact = false,
}: InstinctAgentProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const liveKeySet = isConfiguredPublishableKey(publishableKey);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;
    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          agent,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not reach assistant.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "No response received.",
          provider: data.provider,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        compact ? "h-[460px]" : "h-[600px]",
        className
      )}
    >
      {/* Status Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-muted/40 px-3.5 py-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {liveKeySet ? "Connected" : "Online"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
              title="Reset conversation"
              aria-label="Reset conversation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00629B] to-sky-500 text-white shadow-md">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="mt-3.5 font-display text-base font-bold text-foreground">
              {welcome?.title || "How can I help?"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">
              Ask about verified IEEE Kerala opportunities, scholarships, jobs, and upcoming events.
            </p>
            {welcome?.starters && welcome.starters.length > 0 && (
              <div className="mt-5 grid w-full max-w-md gap-2">
                {welcome.starters.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void sendMessage(starter)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-background/80 px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-secondary cursor-pointer"
                  >
                    <span className="line-clamp-2">{starter}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "flex gap-2.5",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] space-y-1",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background/90 text-foreground"
                  )}
                >
                  {msg.role === "assistant" ? (
                    <div className="space-y-1">{renderFormattedText(msg.content)}</div>
                  ) : (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {loading && (
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <span>Thinking…</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-border bg-card p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          disabled={loading}
          aria-label="Message AI assistant"
          className="h-10 flex-1 rounded-xl border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        />
        <Button
          type="submit"
          size="icon"
          disabled={loading || !input.trim()}
          className="h-10 w-10 shrink-0 rounded-xl"
          aria-label="Send message"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}
