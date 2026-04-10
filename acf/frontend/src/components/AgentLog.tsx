import { useEffect, useRef } from "react";
import type { LogEntry } from "../types";

interface Props {
  logs: LogEntry[];
}

const agentColor: Record<string, string> = {
  "Research Agent":   "text-violet-400",
  "Copywriter Agent": "text-sky-400",
  "Editor Agent":     "text-emerald-400",
  "System":           "text-red-400",
};

export function AgentLog({ logs }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="h-44 overflow-y-auto rounded-lg bg-zinc-950 px-4 py-3 font-mono text-xs leading-relaxed">
      {logs.length === 0 && (
        <p className="text-zinc-600">Waiting for pipeline to start…</p>
      )}
      {logs.map((entry, i) => (
        <div key={i} className="mb-0.5">
          <span className="text-zinc-500">[{entry.timestamp}] </span>
          <span className={agentColor[entry.agent] ?? "text-zinc-400"}>
            {entry.agent}:{" "}
          </span>
          <span className="text-zinc-300">{entry.message}</span>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
