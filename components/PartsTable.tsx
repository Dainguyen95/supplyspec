"use client";

import Link from "next/link";
import { ElectronicPart } from "@/types/part";
import { LifecycleBadge } from "./LifecycleBadge";
import { RiskBadge } from "./RiskBadge";
import {
  ArrowUpDown,
  Check,
  X,
  GitCompare,
  ChevronRight,
} from "lucide-react";

export type SortField =
  | "MPN"
  | "RiskScore"
  | "LeadTimeWeeks"
  | "StockCount"
  | "UnitPrice";

interface PartsTableProps {
  parts: ElectronicPart[];
  selectedMpn: string | null;
  onSelectPart: (part: ElectronicPart) => void;
  sortField: SortField;
  sortAsc: boolean;
  onSort: (field: SortField) => void;
}

export function PartsTable({
  parts,
  selectedMpn,
  onSelectPart,
  sortField,
  onSort,
}: PartsTableProps) {
  const renderSortButton = (label: string, field: SortField) => (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:text-slate-900 ${
        sortField === field ? "text-blue-600" : "text-slate-500"
      }`}
    >
      {label}
      <ArrowUpDown className="h-3 w-3" />
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs">
            <tr>
              <th className="px-4 py-3.5">
                {renderSortButton("MPN / Manufacturer", "MPN")}
              </th>
              <th className="px-4 py-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Category & Description
              </th>
              <th className="px-4 py-3.5 font-semibold uppercase tracking-wider text-slate-500">
                Lifecycle
              </th>
              <th className="px-4 py-3.5 font-semibold uppercase tracking-wider text-slate-500">
                RoHS
              </th>
              <th className="px-4 py-3.5">
                {renderSortButton("Risk", "RiskScore")}
              </th>
              <th className="px-4 py-3.5">
                {renderSortButton("Lead Time", "LeadTimeWeeks")}
              </th>
              <th className="px-4 py-3.5 text-right">
                {renderSortButton("Stock", "StockCount")}
              </th>
              <th className="px-4 py-3.5 text-right">
                {renderSortButton("Unit Price", "UnitPrice")}
              </th>
              <th className="px-4 py-3.5 text-center font-semibold uppercase tracking-wider text-slate-500">
                Cross-Refs
              </th>
              <th className="px-3 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {parts.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-4 py-12 text-center text-sm text-slate-500"
                >
                  Không tìm thấy linh kiện phù hợp với bộ lọc hiện tại.
                </td>
              </tr>
            ) : (
              parts.map((part) => {
                const isSelected = selectedMpn === part.MPN;
                return (
                  <tr
                    key={part.MPN}
                    onClick={() => onSelectPart(part)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50/70"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <Link
                        href={`/part/${encodeURIComponent(part.MPN)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-mono text-sm font-semibold text-blue-700 hover:text-navy-900 hover:underline"
                      >
                        {part.MPN}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {part.Manufacturer}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <div className="text-xs font-medium text-slate-700">
                        {part.Category}
                      </div>
                      <div
                        className="truncate text-xs text-slate-500"
                        title={part.Description}
                      >
                        {part.Description}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <LifecycleBadge status={part.LifecycleStatus} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {part.RoHS === "Yes" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <Check className="h-3.5 w-3.5" />
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                          <X className="h-3.5 w-3.5" />
                          No
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <RiskBadge score={part.RiskScore} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-slate-700 tabular-nums">
                      {part.LeadTimeWeeks} wks
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-medium tabular-nums">
                      <span
                        className={
                          part.StockCount === 0
                            ? "font-semibold text-rose-600"
                            : "text-slate-700"
                        }
                      >
                        {part.StockCount.toLocaleString("en-US")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-800 tabular-nums">
                      ${part.UnitPrice.toFixed(part.UnitPrice < 0.1 ? 3 : 2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        <GitCompare className="h-3 w-3 text-slate-500" />
                        {part.CrossReferences.length}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right text-slate-400">
                      <ChevronRight className="h-4 w-4" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
