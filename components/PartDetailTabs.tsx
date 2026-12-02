"use client";

import { useState } from "react";
import { ElectronicPart } from "@/types/part";
import { PartExtendedData } from "@/data/partDetails";
import { LifecycleBadge } from "./LifecycleBadge";
import {
  FileDown,
  ShieldCheck,
  ShieldAlert,
  BarChart3,
  Cpu,
  GitCompare,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";

type TabId = "overview" | "specs" | "cross-refs";

interface PartDetailTabsProps {
  part: ElectronicPart;
  extended: PartExtendedData;
}

function getBarColor(score: number) {
  if (score >= 7) return "bg-red-500";
  if (score >= 4) return "bg-amber-500";
  return "bg-emerald-500";
}

function getScoreTextColor(score: number) {
  if (score >= 7) return "text-red-700";
  if (score >= 4) return "text-amber-700";
  return "text-emerald-700";
}

export function PartDetailTabs({ part, extended }: PartDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadDatasheet = () => {
    const content = [
      `SUPPLYSPEC.COM - COMPONENT DATASHEET SUMMARY`,
      `============================================`,
      `MPN: ${part.MPN}`,
      `Manufacturer: ${part.Manufacturer}`,
      `Category: ${part.Category}`,
      `Lifecycle Status: ${part.LifecycleStatus}`,
      `RoHS Compliant: ${part.RoHS}`,
      `Description: ${part.Description}`,
      ``,
      `PARAMETRIC SPECIFICATIONS`,
      `-------------------------`,
      `Package: ${extended.parametricSpecs.package}`,
      `Operating Voltage: ${extended.parametricSpecs.voltageRange}`,
      `Operating Temp: ${extended.parametricSpecs.operatingTemp}`,
      `Mounting Type: ${extended.parametricSpecs.mountingType}`,
      `MSL: ${extended.parametricSpecs.msl}`,
      `Pin Count: ${extended.parametricSpecs.pinCount}`,
      ...extended.parametricSpecs.extraSpecs.map(
        (s) => `${s.label}: ${s.value}`
      ),
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${part.MPN.replace(/[/\\]/g, "_")}-Datasheet.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  const tabs: { id: TabId; label: string; icon: typeof BarChart3 }[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "specs", label: "Parametric Specs", icon: SlidersHorizontal },
    {
      id: "cross-refs",
      label: `Cross-References (${part.CrossReferences.length})`,
      icon: GitCompare,
    },
  ];

  const riskMetrics = [
    {
      name: "Lifecycle Risk",
      score: extended.riskBreakdown.lifecycleRisk,
      desc: "Đánh giá nguy cơ ngừng sản xuất (NRND/EOL/Obsolete) và lộ trình thay thế.",
    },
    {
      name: "Supply Chain Risk",
      score: extended.riskBreakdown.supplyChainRisk,
      desc: "Dựa trên tồn kho toàn cầu, số lượng nhà phân phối và Lead Time.",
    },
    {
      name: "Compliance Risk",
      score: extended.riskBreakdown.complianceRisk,
      desc: "Mức độ tuân thủ tiêu chuẩn môi trường RoHS / REACH.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-slate-200 bg-white px-2 sm:px-4 rounded-t-xl">
        <nav className="-mb-px flex gap-2 overflow-x-auto sm:gap-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-semibold transition ${
                  isActive
                    ? "border-navy-900 text-navy-900"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Main Info + Datasheet */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <h2 className="flex items-center gap-2 text-base font-bold text-navy-900">
                  <Cpu className="h-4 w-4 text-blue-600" />
                  Thông tin tổng quan linh kiện
                </h2>

                <button
                  type="button"
                  onClick={handleDownloadDatasheet}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-800"
                >
                  {downloaded ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Đã tải Datasheet!
                    </>
                  ) : (
                    <>
                      <FileDown className="h-4 w-4" />
                      Tải Datasheet (Giả lập)
                    </>
                  )}
                </button>
              </div>

              <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                {part.Description}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Mã linh kiện (MPN)
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-bold text-navy-900">
                    {part.MPN}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Hãng sản xuất
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">
                    {part.Manufacturer}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Kiểu chân (Package)
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">
                    {extended.parametricSpecs.package}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Tuân thủ RoHS
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                    {part.RoHS === "Yes" ? (
                      <>
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <span className="text-emerald-700">RoHS Compliant</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4 text-red-600" />
                        <span className="text-red-700">Non-RoHS</span>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right: Risk Score Bar Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-navy-900">
                Phân tích Risk Score
              </h2>
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                  part.RiskScore >= 7
                    ? "bg-red-50 text-red-700"
                    : part.RiskScore >= 4
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                Tổng: {part.RiskScore}/10
              </span>
            </div>

            <div className="mt-5 space-y-5">
              {riskMetrics.map((metric) => (
                <div key={metric.name}>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700">{metric.name}</span>
                    <span
                      className={`tabular-nums ${getScoreTextColor(
                        metric.score
                      )}`}
                    >
                      {metric.score} / 10
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                        metric.score
                      )}`}
                      style={{ width: `${metric.score * 10}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">
                    {metric.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PARAMETRIC SPECS */}
      {activeTab === "specs" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <h2 className="text-base font-bold text-navy-900">
              Thông số kỹ thuật chi tiết (Parametric Specifications)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dữ liệu tham số điện, nhiệt độ và cơ khí của {part.MPN}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50/70 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-1/3 px-6 py-3">Thuộc tính (Parameter)</th>
                  <th className="px-6 py-3">Giá trị (Value)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Kiểu chân đóng gói (Package / Case)
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-navy-900">
                    {extended.parametricSpecs.package}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Dải điện áp hoạt động (Operating Voltage)
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-navy-900">
                    {extended.parametricSpecs.voltageRange}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Nhiệt độ hoạt động (Operating Temperature)
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-navy-900">
                    {extended.parametricSpecs.operatingTemp}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Kiểu lắp đặt (Mounting Type)
                  </td>
                  <td className="px-6 py-3.5 text-slate-800">
                    {extended.parametricSpecs.mountingType}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Số chân (Pin Count)
                  </td>
                  <td className="px-6 py-3.5 text-slate-800">
                    {extended.parametricSpecs.pinCount}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-600">
                    Độ nhạy ẩm (MSL)
                  </td>
                  <td className="px-6 py-3.5 text-slate-800">
                    {extended.parametricSpecs.msl}
                  </td>
                </tr>
                {extended.parametricSpecs.extraSpecs.map((spec) => (
                  <tr key={spec.label}>
                    <td className="px-6 py-3.5 font-medium text-slate-600">
                      {spec.label}
                    </td>
                    <td className="px-6 py-3.5 text-slate-800">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CROSS-REFERENCES */}
      {activeTab === "cross-refs" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <h2 className="text-base font-bold text-navy-900">
              So sánh Mã thay thế tương đương (Cross-References Comparison)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Đối chiếu thông số giữa linh kiện gốc ({part.MPN}) và các mã đề
              xuất từ hãng khác
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">MPN / Hãng sản xuất</th>
                  <th className="px-5 py-3.5">Mức độ tương đương</th>
                  <th className="px-5 py-3.5">Vòng đời</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Dải nhiệt độ</th>
                  <th className="px-5 py-3.5">Khác biệt nổi bật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {/* Baseline row: Current Part */}
                <tr className="bg-navy-50/70">
                  <td className="px-5 py-4">
                    <span className="inline-block rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      Linh kiện gốc
                    </span>
                    <div className="mt-1 font-mono text-sm font-bold text-navy-900">
                      {part.MPN}
                    </div>
                    <div className="text-xs text-slate-600">
                      {part.Manufacturer}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-navy-900">
                    Baseline (100%)
                  </td>
                  <td className="px-5 py-4">
                    <LifecycleBadge status={part.LifecycleStatus} />
                  </td>
                  <td className="px-5 py-4 text-xs font-medium text-slate-700">
                    {extended.parametricSpecs.package}
                  </td>
                  <td className="px-5 py-4 text-xs font-medium text-slate-700">
                    {extended.parametricSpecs.operatingTemp}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    Thông số chuẩn đối chiếu
                  </td>
                </tr>

                {/* Cross-Reference rows */}
                {part.CrossReferences.map((xref) => {
                  const cmp = extended.crossRefComparisons[xref.mpn];
                  return (
                    <tr key={xref.mpn} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <div className="font-mono text-sm font-bold text-blue-700">
                          {xref.mpn}
                        </div>
                        <div className="text-xs text-slate-500">
                          {xref.manufacturer}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            cmp.isExactDropIn
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {cmp.equivalencePercent}% ({xref.matchType})
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <LifecycleBadge status={xref.lifecycleStatus} />
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-700">
                        {cmp.package}
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <span
                          className={
                            cmp.operatingTemp !==
                            extended.parametricSpecs.operatingTemp
                              ? "rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800"
                              : "text-slate-700"
                          }
                        >
                          {cmp.operatingTemp}
                        </span>
                      </td>
                      <td className="max-w-xs px-5 py-4 text-xs">
                        <div
                          className={`flex items-start gap-1.5 font-medium ${
                            cmp.isExactDropIn
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {cmp.isExactDropIn ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{cmp.diffLabel}</span>
                        </div>
                        {xref.notes && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            {xref.notes}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
