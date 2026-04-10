import { useState, useRef } from "react";
import type { Tone, CampaignRun } from "../types";
import { SUPPORTED_LANGUAGES, SUPPORTED_TONES } from "../types";
import { fetchUrl } from "../services/api";
import { HistoryPanel } from "../components/HistoryPanel";
import { usePipelineStore } from "../store/pipelineStore";
import { toast } from "../components/Toast";

const EXAMPLE = `We are launching TaskFlow AI, a project management platform for remote engineering teams and startup founders overwhelmed by scattered tools and missed deadlines.

Key features: AI project planner that auto-generates sprint plans from a goal description, smart deadline prediction that warns 5 days before a task risks slipping, Slack and GitHub integration that auto-updates task status when a PR is merged, team workload balancer that flags when any member exceeds 40 hours/week, and one-click standup report generator.

Pricing: Free plan for up to 3 users. Growth plan at $18/month per team (up to 15 users). Scale plan at $49/month (unlimited users, priority support, custom integrations).

Target audience: remote startup teams of 3–50 who juggle Jira, Notion, and Slack but feel like none of them talk to each other.

Value proposition: TaskFlow AI replaces three tools with one — and actually tells you when something is about to go wrong before it does.`;

interface Props {
  onSubmit: (source: string, tone: Tone, language: string) => void;
}

export function UploadPage({ onSubmit }: Props) {
  const [source, setSource] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const { tone, language, setTone, setLanguage, history, setFactSheet, setDrafts, setVerdict } = usePipelineStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFetchUrl = async () => {
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    try {
      const text = await fetchUrl(urlInput.trim());
      setSource(text);
      setUrlInput("");
      toast("URL content loaded successfully", "success");
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to fetch URL", "error");
    } finally {
      setUrlLoading(false);
    }
  };

  const handleLoadHistory = (run: CampaignRun) => {
    setFactSheet(run.factSheet);
    setDrafts(run.drafts);
    setVerdict(run.verdict);
    setTone(run.tone);
    setLanguage(run.language);
    onSubmit(run.factSheet.value_proposition, run.tone, run.language);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12">
      {showHistory && (
        <HistoryPanel
          history={history}
          onLoad={handleLoadHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      <div className="w-full max-w-2xl">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Multi-Agent AI Pipeline
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Autonomous Content Factory</h1>
            <p className="mt-2 text-zinc-500">Paste any source document. Three AI agents research, write, and edit your full campaign.</p>
          </div>
          <button
            onClick={() => setShowHistory(true)}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors flex-shrink-0 ml-4"
          >
            📂 History {history.length > 0 && <span className="rounded-full bg-zinc-200 px-1.5">{history.length}</span>}
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          {/* URL input */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 uppercase tracking-wider">Import from URL</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
                placeholder="https://example.com/product-page"
                className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800 placeholder-zinc-400 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
              />
              <button
                onClick={handleFetchUrl}
                disabled={urlLoading || !urlInput.trim()}
                className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 transition-colors"
              >
                {urlLoading ? "Fetching…" : "Fetch"}
              </button>
            </div>
          </div>

          {/* Text input */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 uppercase tracking-wider">Or paste text directly</label>
            <textarea
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Paste a product brief, feature announcement, press release, or any source document…"
              className="h-44 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-800 placeholder-zinc-400 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
            <div className="mt-1 flex justify-between">
              <span className="text-xs text-zinc-400">{source.length} / 8000 characters</span>
              {source.length > 8000 && <span className="text-xs text-red-500">Too long — trim to 8000 chars</span>}
            </div>
          </div>

          {/* Tone + Language */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-500 uppercase tracking-wider">Tone</label>
              <div className="grid grid-cols-2 gap-1.5">
                {SUPPORTED_TONES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTone(t.value)}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                      tone === t.value
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <p className="text-xs font-semibold">{t.label}</p>
                    <p className={`text-xs ${tone === t.value ? "text-zinc-400" : "text-zinc-400"}`}>{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-500 uppercase tracking-wider">Output language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                Content will be generated in {language} regardless of input language.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => onSubmit(source.trim(), tone, language)}
              disabled={source.trim().length < 50 || source.length > 8000}
              className="rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              ▶ Run Content Factory
            </button>
            <button
              onClick={() => setSource(EXAMPLE)}
              className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
            >
              Load example
            </button>
            <span className="ml-auto text-xs text-zinc-400">~15–30 seconds</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            { icon: "🔍", title: "Research Agent",   desc: "Extracts facts, flags ambiguities" },
            { icon: "✍️", title: "Copywriter Agent", desc: "Blog · Social · Email in your language" },
            { icon: "✅", title: "Editor Agent",      desc: "Rejects generic or hallucinated content" },
          ].map((a) => (
            <div key={a.title} className="rounded-xl border border-zinc-200 bg-white p-3 text-center">
              <div className="mb-1 text-xl">{a.icon}</div>
              <p className="text-xs font-semibold text-zinc-800">{a.title}</p>
              <p className="text-xs text-zinc-500">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <input ref={fileRef} type="file" accept=".txt" className="hidden" />
    </div>
  );
}
