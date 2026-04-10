import { AgentCard } from "../components/AgentCard";
import { AgentLog } from "../components/AgentLog";
import { FactSheetPanel } from "../components/FactSheetPanel";
import { OutputCard } from "../components/OutputCard";
import { usePipelineStore } from "../store/pipelineStore";
import { regenContent, exportKit } from "../services/api";
import { toast } from "../components/Toast";
import type { Verdict } from "../types";

interface Props { onReset: () => void; }

const AGENTS = [
  { emoji: "🔍", name: "Research Agent",   role: "Lead Research & Fact-Check" },
  { emoji: "✍️", name: "Copywriter Agent", role: "Creative Copywriter" },
  { emoji: "✅", name: "Editor Agent",      role: "Editor-in-Chief / QC" },
];

export function PipelinePage({ onReset }: Props) {
  const { agents, logs, factSheet, drafts, verdict, status, tone, language, updateDraft } = usePipelineStore();

  const getVerdict = (type: "blog" | "social" | "email"): Verdict => {
    if (!drafts) return "pending";
    if (!verdict) return "reviewing";
    return verdict[`${type}_verdict`];
  };

  const handleRegen = async (type: "blog" | "social" | "email") => {
    if (!factSheet || !verdict) return;
    const revised = await regenContent(factSheet, verdict.correction_notes, type, tone, language);
    updateDraft(type, revised);
  };

  const handleExport = () => {
    if (!factSheet || !drafts) return;
    exportKit(factSheet, drafts, logs, tone, language);
    toast("Campaign kit exported!", "success");
  };

  const progress =
    status === "idle" ? 0
    : agents[2] === "done" ? 100
    : agents[1] === "done" ? 70
    : agents[0] === "done" ? 35
    : 10;

  const toneLabel = tone.charAt(0).toUpperCase() + tone.slice(1);

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚡</span>
            <span className="font-semibold text-zinc-900">Autonomous Content Factory</span>
            <span className="text-xs text-zinc-400 ml-1">· {toneLabel} · {language}</span>
          </div>
          <div className="flex items-center gap-3">
            {status === "done" && drafts && factSheet && (
              <button onClick={handleExport} className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 transition-colors">
                ⬇ Export kit
              </button>
            )}
            <button onClick={onReset} className="rounded-lg border border-zinc-200 px-4 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors">
              ← New campaign
            </button>
          </div>
        </div>
        <div className="h-0.5 w-full bg-zinc-100">
          <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
        <div className="grid grid-cols-3 gap-4">
          {AGENTS.map((a, i) => <AgentCard key={a.name} {...a} state={agents[i]} />)}
        </div>

        <section>
          <Label>Live agent communication log</Label>
          <AgentLog logs={logs} />
        </section>

        {factSheet && (
          <section>
            <Label>Source of truth — fact-sheet</Label>
            <FactSheetPanel factSheet={factSheet} />
          </section>
        )}

        {(drafts || status === "running") && (
          <section>
            <Label>Campaign outputs</Label>
            <div className="grid grid-cols-2 gap-4">
              <OutputCard fullWidth icon="📝" label="Blog post — 500 words" content={drafts?.blog ?? ""} verdict={getVerdict("blog")} onRegen={() => handleRegen("blog")} />
              <OutputCard icon="📱" label="Social thread — 5 posts" content={drafts?.social ?? ""} verdict={getVerdict("social")} onRegen={() => handleRegen("social")} />
              <OutputCard icon="📧" label="Email teaser" content={drafts?.email ?? ""} verdict={getVerdict("email")} onRegen={() => handleRegen("email")} />
            </div>
          </section>
        )}

        {verdict && verdict.correction_notes !== "All pieces approved." && (
          <section>
            <Label>Editor correction notes</Label>
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 leading-relaxed">
              {verdict.correction_notes}
            </div>
          </section>
        )}

        {status === "done" && verdict && (
          <div className={`rounded-xl border px-4 py-3 ${verdict.overall === "approved" ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
            <p className={`text-sm font-semibold ${verdict.overall === "approved" ? "text-emerald-800" : "text-amber-800"}`}>
              {verdict.overall === "approved"
                ? "✓ All outputs approved — your campaign kit is ready."
                : "⚠ Some pieces need revision — use Regenerate above, then export."}
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-semibold text-red-800">Pipeline failed — check the log above for details.</p>
            <button onClick={onReset} className="mt-2 text-sm text-red-700 underline">Start over</button>
          </div>
        )}
      </main>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">{children}</p>;
}
