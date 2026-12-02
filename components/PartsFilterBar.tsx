"use client";

import { LifecycleStatus, RoHSStatus } from "@/types/part";
import { Search, Filter, RotateCcw, Download } from "lucide-react";

interface PartsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  lifecycle: LifecycleStatus | "ALL";
  onLifecycleChange: (value: LifecycleStatus | "ALL") => void;
  rohs: RoHSStatus | "ALL";
  onRohsChange: (value: RoHSStatus | "ALL") => void;
  onReset: () => void;
  onExportCsv: () => void;
  resultCount: number;
}

export function PartsFilterBar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
  lifecycle,
  onLifecycleChange,
  rohs,
  onRohsChange,
  onReset,
  onExportCsv,
  resultCount,
}: PartsFilterBarProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo MPN, Hãng sản xuất, Mô tả hoặc Mã thay thế (VD: STM32, Murata, GD32)..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>Lọc:</span>
          </div>

          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={lifecycle}
            onChange={(e) =>
              onLifecycleChange(e.target.value as LifecycleStatus | "ALL")
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">Vòng đời: Tất cả</option>
            <option value="Active">Active</option>
            <option value="NRND">NRND</option>
            <option value="EOL">EOL</option>
            <option value="Obsolete">Obsolete</option>
          </select>

          <select
            value={rohs}
            onChange={(e) => onRohsChange(e.target.value as RoHSStatus | "ALL")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">RoHS: Tất cả</option>
            <option value="Yes">RoHS: Yes</option>
            <option value="No">RoHS: No</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            title="Đặt lại bộ lọc"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất BOM ({resultCount})
          </button>
        </div>
      </div>
    </div>
  );
}
