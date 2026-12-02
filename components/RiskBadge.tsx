export function RiskBadge({ score }: { score: number }) {
  let colorClass = "bg-emerald-100 text-emerald-800 border-emerald-200";
  let barColor = "bg-emerald-500";
  let label = "Low";

  if (score >= 7) {
    colorClass = "bg-rose-100 text-rose-800 border-rose-200";
    barColor = "bg-rose-500";
    label = "High";
  } else if (score >= 4) {
    colorClass = "bg-amber-100 text-amber-800 border-amber-200";
    barColor = "bg-amber-500";
    label = "Med";
  }

  return (
    <div className="inline-flex items-center gap-2">
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${colorClass}`}
        title={`Risk Score: ${score}/10 (${label})`}
      >
        {score}/10
        <span className="text-[10px] font-normal opacity-80">({label})</span>
      </span>
      <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-200 sm:block">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${Math.min(score * 10, 100)}%` }}
        />
      </div>
    </div>
  );
}
