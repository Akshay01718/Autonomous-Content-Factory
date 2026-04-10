import type { CampaignRun } from "../types";

interface Props {
  history: CampaignRun[];
  onLoad: (run: CampaignRun) => void;
  onClose: () => void;
}

export function HistoryPanel({ history, onLoad, onClose }: Props) {
  if (history.length === 0) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40" onClick={onClose}>
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
          <p className="text-2xl mb-2">📂</p>
          <p className="font-semibold text-zinc-800">No history yet</p>
          <p className="text-sm text-zinc-500 mt-1">Completed pipeline runs will appear here.</p>
          <button onClick={onClose} className="mt-4 rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/40 pt-16 px-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <p className="font-semibold text-zinc-900">Campaign history</p>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">✕</button>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-zinc-100">
          {history.map((run) => (
            <button
              key={run.id}
              onClick={() => { onLoad(run); onClose(); }}
              className="w-full text-left px-5 py-3 hover:bg-zinc-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-zinc-800">{run.productName}</p>
                <span className="text-xs text-zinc-400">
                  {new Date(run.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex gap-2 mt-1">
                <span className="text-xs bg-zinc-100 text-zinc-600 rounded-full px-2 py-0.5 capitalize">{run.tone}</span>
                <span className="text-xs bg-zinc-100 text-zinc-600 rounded-full px-2 py-0.5">{run.language}</span>
                <span className={`text-xs rounded-full px-2 py-0.5 ${run.verdict.overall === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {run.verdict.overall === "approved" ? "All approved" : "Needs revision"}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
