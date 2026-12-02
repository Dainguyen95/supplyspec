"use client";

import Link from "next/link";
import { ElectronicPart } from "@/types/part";
import { LifecycleBadge } from "./LifecycleBadge";
import { RiskBadge } from "./RiskBadge";
import {
  X,
  Building2,
  Layers,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Package,
  DollarSign,
  GitCompare,
  Info,
  ExternalLink,
} from "lucide-react";

interface PartDetailDrawerProps {
  part: ElectronicPart | null;
  onClose: () => void;
}

export function PartDetailDrawer({ part, onClose }: PartDetailDrawerProps) {
  if (!part) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xl font-bold text-blue-700">
                {part.MPN}
              </span>
              <LifecycleBadge status={part.LifecycleStatus} />
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {part.Manufacturer}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" />
                {part.Category}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng chi tiết"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Thông số & Mô tả kỹ thuật
            </h3>
            <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
              {part.Description}
            </p>
          </div>

          {/* Risk & Compliance Grid */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Chỉ số Chuỗi cung ứng & Tuân thủ
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="text-xs text-slate-500">Risk Score</div>
                <div className="mt-1.5">
                  <RiskBadge score={part.RiskScore} />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3">
                <div className="text-xs text-slate-500">Tuân thủ RoHS</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                  {part.RoHS === "Yes" ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span className="text-emerald-700">RoHS Compliant</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 text-rose-600" />
                      <span className="text-rose-700">Non-RoHS (Leaded)</span>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Lead Time
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {part.LeadTimeWeeks} tuần
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Package className="h-3.5 w-3.5" />
                  Tồn kho toàn cầu (Stock)
                </div>
                <div
                  className={`mt-1 font-mono text-base font-bold ${
                    part.StockCount === 0 ? "text-rose-600" : "text-slate-900"
                  }`}
                >
                  {part.StockCount.toLocaleString("en-US")} pcs
                </div>
              </div>

              <div className="col-span-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <DollarSign className="h-4 w-4 text-slate-500" />
                  Đơn giá tham chiếu (1k+ pcs)
                </div>
                <div className="font-mono text-lg font-bold text-slate-900">
                  ${part.UnitPrice.toFixed(part.UnitPrice < 0.1 ? 3 : 2)} USD
                </div>
              </div>
            </div>
          </div>

          {/* Cross References */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <GitCompare className="h-3.5 w-3.5 text-blue-600" />
                Mã thay thế tương đương (Cross-References)
              </h3>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                {part.CrossReferences.length} gợi ý
              </span>
            </div>

            <div className="space-y-2.5">
              {part.CrossReferences.map((xref) => (
                <div
                  key={xref.mpn}
                  className="rounded-lg border border-slate-200 p-3.5 transition hover:border-blue-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {xref.mpn}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {xref.manufacturer}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {xref.matchType}
                      </span>
                      <LifecycleBadge status={xref.lifecycleStatus} />
                    </div>
                  </div>
                  {xref.notes && (
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
                      <span>{xref.notes}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
          <Link
            href={`/part/${encodeURIComponent(part.MPN)}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800"
          >
            <span>Xem trang chi tiết đầy đủ (Specs &amp; Risk Chart)</span>
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
