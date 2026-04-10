import type { FactSheet } from "../types";

interface Props {
  factSheet: FactSheet;
}

export function FactSheetPanel({ factSheet }: Props) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
      <div className="border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Source of Truth — Fact-Sheet
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 p-4 text-sm">
        <Row label="Product" value={factSheet.product_name} />
        <Row label="Tagline" value={factSheet.tagline} />
        <Row label="Pricing" value={factSheet.pricing} />
        <Row label="Audience" value={factSheet.target_audience} />
        <div className="col-span-2">
          <Row label="Value Proposition" value={factSheet.value_proposition} />
        </div>
        <div className="col-span-2">
          <p className="mb-1 text-xs font-semibold text-zinc-500">Core Features</p>
          <ul className="list-inside list-disc space-y-0.5 text-zinc-700">
            {factSheet.core_features.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </div>
        {factSheet.ambiguous_statements.length > 0 && (
          <div className="col-span-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="mb-1 text-xs font-semibold text-amber-700">⚠ Flagged Ambiguities</p>
            <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-800">
              {factSheet.ambiguous_statements.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-zinc-500">{label}</p>
      <p className="text-zinc-800">{value}</p>
    </div>
  );
}
