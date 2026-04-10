import { useState } from "react";
import type { Verdict } from "../types";
import { toast } from "./Toast";

interface Props {
  label: string;
  icon: string;
  content: string;
  verdict: Verdict;
  onRegen?: () => Promise<void>;
  fullWidth?: boolean;
}

const verdictStyles: Record<Verdict, { badge: string; text: string }> = {
  pending:   { badge: "bg-zinc-100 text-zinc-500",         text: "Pending" },
  reviewing: { badge: "bg-amber-100 text-amber-700",       text: "Under review" },
  approved:  { badge: "bg-emerald-100 text-emerald-700",   text: "Approved ✓" },
  rejected:  { badge: "bg-red-100 text-red-700",           text: "Needs revision" },
};

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function charCount(text: string) {
  return text.length;
}

function readTime(text: string) {
  const words = wordCount(text);
  const mins = Math.ceil(words / 200);
  return `${mins} min read`;
}

export function OutputCard({ label, icon, content, verdict, onRegen, fullWidth }: Props) {
  const [regenLoading, setRegenLoading] = useState(false);
  const s = verdictStyles[verdict];
  const isSocial = label.toLowerCase().includes("social");
  const isBlog = label.toLowerCase().includes("blog");

  const displayContent = content
    ? content.replace(/---POST---/g, "\n\n—\n")
    : "";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    toast("Copied to clipboard!", "success");
  };

  const handleRegen = async () => {
    if (!onRegen) return;
    setRegenLoading(true);
    try {
      await onRegen();
      toast("Content regenerated successfully", "success");
    } catch {
      toast("Regeneration failed — try again", "error");
    } finally {
      setRegenLoading(false);
    }
  };

  return (
    <div className={`flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white ${fullWidth ? "col-span-2" : ""}`}>
      <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
        <span className="text-sm font-semibold text-zinc-700">{icon} {label}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.badge}`}>{s.text}</span>
      </div>

      {/* Skeleton while loading */}
      {!content && verdict === "pending" ? (
        <div className="flex-1 space-y-2 p-4">
          {[...Array(isBlog ? 5 : 3)].map((_, i) => (
            <div key={i} className={`h-3 animate-pulse rounded bg-zinc-100 ${i === (isBlog ? 4 : 2) ? "w-2/3" : "w-full"}`} />
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3 max-h-56">
          {displayContent ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">{displayContent}</p>
          ) : (
            <p className="text-sm italic text-zinc-400">Awaiting Copywriter Agent…</p>
          )}
        </div>
      )}

      {/* Metadata */}
      {content && (
        <div className="border-t border-zinc-100 bg-zinc-50 px-4 py-1.5 flex gap-3">
          {isBlog && <span className="text-xs text-zinc-400">{wordCount(content)} words · {readTime(content)}</span>}
          {isSocial && <span className="text-xs text-zinc-400">5 posts · avg {Math.round(charCount(content) / 5)} chars each</span>}
          {!isBlog && !isSocial && <span className="text-xs text-zinc-400">{wordCount(content)} words</span>}
        </div>
      )}

      <div className="flex gap-2 border-t border-zinc-100 bg-zinc-50 px-4 py-2">
        <button
          onClick={handleCopy}
          disabled={!content}
          className="rounded-md border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
        >
          Copy
        </button>
        {verdict === "rejected" && onRegen && (
          <button
            onClick={handleRegen}
            disabled={regenLoading}
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
          >
            {regenLoading ? "Regenerating…" : "↺ Regenerate"}
          </button>
        )}
      </div>
    </div>
  );
}
