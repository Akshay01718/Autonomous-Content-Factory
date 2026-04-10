import type { FactSheet, Drafts, Tone } from "../types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type SSECallback = (
  event: string, agent: string, message: string, data?: Record<string, unknown>
) => void;

export function streamPipeline(
  source: string, tone: Tone, language: string, onEvent: SSECallback
): () => void {
  let closed = false;

  (async () => {
    let res: Response;
    try {
      res = await fetch(`${BASE_URL}/api/pipeline/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, tone, language }),
      });
    } catch {
      onEvent("error", "System", "Cannot reach the server. Is the backend running?");
      return;
    }

    if (!res.ok || !res.body) {
      const body = await res.json().catch(() => ({}));
      onEvent("error", "System", body?.detail ?? `Server error ${res.status}`);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (!closed) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";
      for (const chunk of lines) {
        const line = chunk.trim();
        if (!line.startsWith("data:")) continue;
        try {
          const payload = JSON.parse(line.slice(5).trim());
          onEvent(payload.event, payload.agent, payload.message, payload.data);
        } catch {}
      }
    }
  })().catch((err) => {
    if (!closed) onEvent("error", "System", err.message);
  });

  return () => { closed = true; };
}

export async function fetchUrl(url: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/pipeline/fetch-url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error ?? "Failed to fetch URL");
  return data.text as string;
}

export async function regenContent(
  factSheet: FactSheet, feedback: string,
  contentType: "blog" | "social" | "email",
  tone: Tone, language: string,
): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/pipeline/regen`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fact_sheet: factSheet, feedback, content_type: contentType, tone, language }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error ?? "Regeneration failed");
  return data.content as string;
}

export function exportKit(
  factSheet: FactSheet, drafts: Drafts,
  logs: { timestamp: string; agent: string; message: string }[],
  tone: string, language: string,
): void {
  const content = [
    "=== AUTONOMOUS CONTENT FACTORY — CAMPAIGN KIT ===",
    `Generated: ${new Date().toLocaleString()}`,
    `Tone: ${tone} | Language: ${language}`,
    "",
    "FACT-SHEET", "──────────",
    JSON.stringify(factSheet, null, 2), "",
    "BLOG POST", "─────────", drafts.blog, "",
    "SOCIAL THREAD", "─────────────", drafts.social, "",
    "EMAIL TEASER", "────────────", drafts.email, "",
    "AGENT LOG", "─────────",
    ...logs.map((l) => `[${l.timestamp}] ${l.agent}: ${l.message}`),
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  a.download = `${factSheet.product_name.replace(/\s+/g, "-").toLowerCase()}-campaign-kit.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}
