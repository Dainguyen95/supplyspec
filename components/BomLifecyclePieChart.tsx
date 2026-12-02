"use client";

import { BomAnalysisRow } from "@/lib/bomParser";

interface SliceConfig {
  label: string;
  key: BomAnalysisRow["status"];
  color: string;
  bgClass: string;
}

const SLICE_CONFIGS: SliceConfig[] = [
  {
    label: "Active",
    key: "Active",
    color: "#10b981", // emerald-500
    bgClass: "bg-emerald-500",
  },
  {
    label: "NRND",
    key: "NRND",
    color: "#f59e0b", // amber-500
    bgClass: "bg-amber-500",
  },
  {
    label: "EOL",
    key: "EOL",
    color: "#ef4444", // red-500
    bgClass: "bg-red-500",
  },
  {
    label: "Obsolete",
    key: "Obsolete",
    color: "#991b1b", // red-800
    bgClass: "bg-red-800",
  },
  {
    label: "Not Found",
    key: "Not Found",
    color: "#94a3b8", // slate-400
    bgClass: "bg-slate-400",
  },
];

export function BomLifecyclePieChart({ rows }: { rows: BomAnalysisRow[] }) {
  const total = rows.length;
  const counts = new Map<BomAnalysisRow["status"], number>();

  for (const r of rows) {
    counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = SLICE_CONFIGS.map((cfg) => {
    const count = counts.get(cfg.key) ?? 0;
    const percent = total > 0 ? count / total : 0;
    const strokeDasharray = `${percent * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePercent * circumference;
    cumulativePercent += percent;

    return {
      ...cfg,
      count,
      percent: Math.round(percent * 1000) / 10,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div className="flex flex-col items-center gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row">
      {/* SVG Donut/Pie Chart */}
      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
        <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90">
          {total === 0 ? (
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke="#e2e8f0"
              strokeWidth="24"
            />
          ) : (
            segments.map(
              (seg) =>
                seg.count > 0 && (
                  <circle
                    key={seg.key}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="24"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    className="transition-all duration-500"
                  />
                )
            )
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold text-navy-900">{total}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Dòng BOM
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="w-full flex-1 space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Tỷ lệ Trạng thái vòng đời bảng mạch
        </h3>
        <div className="space-y-2">
          {segments.map((seg) => (
            <div
              key={seg.key}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-sm ${seg.bgClass}`} />
                <span className="font-medium text-slate-700">{seg.label}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-slate-500">{seg.count} mã</span>
                <span className="w-12 text-right font-bold text-navy-900">
                  {seg.percent}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
