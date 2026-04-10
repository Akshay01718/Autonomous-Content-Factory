import type { AgentState } from "../types";

interface Props {
  emoji: string;
  name: string;
  role: string;
  state: AgentState;
}

const stateStyles: Record<AgentState, { card: string; pill: string; label: string }> = {
  idle:   { card: "border-zinc-200 bg-white",          pill: "bg-zinc-100 text-zinc-500",         label: "Idle" },
  active: { card: "border-blue-300 bg-blue-50",        pill: "bg-blue-100 text-blue-700",          label: "Thinking…" },
  done:   { card: "border-emerald-300 bg-emerald-50",  pill: "bg-emerald-100 text-emerald-700",    label: "Done ✓" },
  error:  { card: "border-red-300 bg-red-50",          pill: "bg-red-100 text-red-700",            label: "Error" },
};

export function AgentCard({ emoji, name, role, state }: Props) {
  const s = stateStyles[state];
  return (
    <div className={`rounded-xl border p-4 transition-all duration-300 ${s.card}`}>
      <div className="mb-2 text-2xl">{emoji}</div>
      <p className="text-sm font-semibold text-zinc-900">{name}</p>
      <p className="mb-3 text-xs text-zinc-500">{role}</p>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.pill}`}>
        {state === "active" && (
          <span className="inline-block h-2 w-2 animate-spin rounded-full border border-blue-400 border-t-blue-700" />
        )}
        {s.label}
      </span>
    </div>
  );
}
