"use client";

import { LifecycleStatus } from "@/types/part";
import { LifecycleBadge } from "./LifecycleBadge";
import { Filter, RotateCcw } from "lucide-react";

export type RiskLevel = "Low" | "Medium" | "High";

interface FilterSidebarProps {
  manufacturers: { name: string; count: number }[];
  selectedManufacturers: string[];
  onToggleManufacturer: (manufacturer: string) => void;
  selectedLifecycles: LifecycleStatus[];
  onToggleLifecycle: (status: LifecycleStatus) => void;
  lifecycleCounts: Record<LifecycleStatus, number>;
  selectedRiskLevels: RiskLevel[];
  onToggleRiskLevel: (level: RiskLevel) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

const LIFECYCLE_OPTIONS: LifecycleStatus[] = [
  "Active",
  "NRND",
  "EOL",
  "Obsolete",
];

const RISK_OPTIONS: {
  level: RiskLevel;
  label: string;
  range: string;
  dotColor: string;
}[] = [
  {
    level: "Low",
    label: "Thấp (Low)",
    range: "Score 1–3",
    dotColor: "bg-emerald-500",
  },
  {
    level: "Medium",
    label: "Trung bình (Med)",
    range: "Score 4–6",
    dotColor: "bg-amber-500",
  },
  {
    level: "High",
    label: "Cao (High)",
    range: "Score 7–10",
    dotColor: "bg-red-500",
  },
];

export function FilterSidebar({
  manufacturers,
  selectedManufacturers,
  onToggleManufacturer,
  selectedLifecycles,
  onToggleLifecycle,
  lifecycleCounts,
  selectedRiskLevels,
  onToggleRiskLevel,
  onReset,
  hasActiveFilters,
}: FilterSidebarProps) {
  return (
    <aside className="w-full shrink-0 lg:w-72">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <Filter className="h-4 w-4 text-navy-700" />
            <span>Bộ lọc linh kiện</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại
            </button>
          )}
        </div>

        {/* Trạng thái vòng đời */}
        <div className="border-b border-slate-100 py-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Trạng thái vòng đời
          </h3>
          <div className="space-y-2.5">
            {LIFECYCLE_OPTIONS.map((status) => {
              const checked = selectedLifecycles.includes(status);
              return (
                <label
                  key={status}
                  className="flex cursor-pointer items-center justify-between rounded-md px-1.5 py-1 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleLifecycle(status)}
                      className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-700"
                    />
                    <LifecycleBadge status={status} />
                  </div>
                  <span className="text-xs font-medium text-slate-400 tabular-nums">
                    {lifecycleCounts[status]}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Mức độ rủi ro */}
        <div className="border-b border-slate-100 py-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Mức độ rủi ro
          </h3>
          <div className="space-y-2">
            {RISK_OPTIONS.map((opt) => {
              const checked = selectedRiskLevels.includes(opt.level);
              return (
                <label
                  key={opt.level}
                  className="flex cursor-pointer items-center justify-between rounded-md px-1.5 py-1 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleRiskLevel(opt.level)}
                      className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-700"
                    />
                    <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <span
                        className={`h-2 w-2 rounded-full ${opt.dotColor}`}
                      />
                      {opt.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {opt.range}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Hãng sản xuất */}
        <div className="pt-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Hãng sản xuất
          </h3>
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {manufacturers.map((mfr) => {
              const checked = selectedManufacturers.includes(mfr.name);
              return (
                <label
                  key={mfr.name}
                  className="flex cursor-pointer items-center justify-between rounded-md px-1.5 py-1 transition hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleManufacturer(mfr.name)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-navy-900 focus:ring-navy-700"
                    />
                    <span
                      className="truncate text-xs font-medium text-slate-700"
                      title={mfr.name}
                    >
                      {mfr.name}
                    </span>
                  </div>
                  <span className="ml-2 shrink-0 text-xs text-slate-400 tabular-nums">
                    {mfr.count}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
