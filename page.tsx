"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { BomLifecyclePieChart } from "@/components/BomLifecyclePieChart";
import { LifecycleBadge } from "@/components/LifecycleBadge";
import { RiskBadge } from "@/components/RiskBadge";
import { PartDetailDrawer } from "@/components/PartDetailDrawer";
import {
  analyzeBomWithMapping,
  BomColumnMapping,
  parseBomCsvSheet,
  parseBomFileToSheet,
  ParsedBomSheet,
  SAMPLE_BOM_CSV,
} from "@/lib/bomParser";
import { ElectronicPart } from "@/types/part";
import {
  Upload,
  Sparkles,
  Download,
  FileSpreadsheet,
  AlertOctagon,
  CheckCircle2,
  GitCompare,
  HelpCircle,
  Columns3,
} from "lucide-react";

export default function BomManagerPage() {
  const [sheet, setSheet] = useState<ParsedBomSheet | null>(null);
  const [mapping, setMapping] = useState<BomColumnMapping | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isLookingUpLive, setIsLookingUpLive] = useState(false);
  const [activeProviders, setActiveProviders] = useState<string[]>([]);
  const [livePartsCache, setLivePartsCache] = useState<
    Record<string, ElectronicPart>
  >({});
  const [selectedPart, setSelectedPart] = useState<ElectronicPart | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/parts/lookup")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.activeProviders)) {
          setActiveProviders(data.activeProviders);
        }
      })
      .catch(() => {});
  }, []);

  const baseRows = useMemo(() => {
    if (!sheet || !mapping) return [];
    return analyzeBomWithMapping(sheet, mapping);
  }, [sheet, mapping]);

  const rows = useMemo(() => {
    return baseRows.map((row) => {
      if (row.matchedPart) return row;
      const live = livePartsCache[row.inputMpn.toLowerCase()];
      if (!live) return row;
      return {
        ...row,
        matchedPart: live,
        status: live.LifecycleStatus,
      };
    });
  }, [baseRows, livePartsCache]);

  useEffect(() => {
    if (baseRows.length === 0 || activeProviders.length === 0) return;

    const missingMpns = Array.from(
      new Set(
        baseRows
          .filter(
            (r) =>
              !r.matchedPart && !livePartsCache[r.inputMpn.toLowerCase()]
          )
          .map((r) => r.inputMpn)
      )
    );

    if (missingMpns.length === 0) return;

    let cancelled = false;
    const runLookup = async () => {
      setIsLookingUpLive(true);
      try {
        const BATCH = 30;
        for (let i = 0; i < missingMpns.length; i += BATCH) {
          if (cancelled) break;
          const chunk = missingMpns.slice(i, i + BATCH);
          const res = await fetch("/api/parts/lookup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mpns: chunk }),
          });
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.results && !cancelled) {
            setLivePartsCache((prev) => ({ ...prev, ...data.results }));
          }
        }
      } finally {
        if (!cancelled) setIsLookingUpLive(false);
      }
    };

    runLookup();
    return () => {
      cancelled = true;
    };
  }, [baseRows, activeProviders, livePartsCache]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setIsParsing(true);
    try {
      const detected = await parseBomFileToSheet(file);
      if (!detected || detected.dataRows.length === 0) {
        setErrorMsg(
          `Không đọc được dòng dữ liệu nào từ "${file.name}". Hãy kiểm tra file có dữ liệu BOM không bị trống.`
        );
      } else {
        setSheet(detected);
        setMapping(detected.mapping);
        setFileName(file.name);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(
        `Lỗi khi đọc file "${file.name}". Vui lòng thử lưu lại dưới dạng .xlsx hoặc .csv rồi tải lại.`
      );
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  };

  const handleUseSampleBom = () => {
    setErrorMsg(null);
    const detected = parseBomCsvSheet(SAMPLE_BOM_CSV);
    if (detected) {
      setSheet(detected);
      setMapping(detected.mapping);
      setFileName("sample-controller-board-bom.csv");
    }
  };

  const summary = useMemo(() => {
    const matched = rows.filter((r) => r.matchedPart !== null);
    const critical = rows.filter(
      (r) => r.status === "EOL" || r.status === "Obsolete"
    );
    const warning = rows.filter((r) => r.status === "NRND");
    const estimatedCost = matched.reduce(
      (sum, r) => sum + (r.matchedPart?.UnitPrice ?? 0) * r.quantity,
      0
    );

    return {
      totalLines: rows.length,
      matchedCount: matched.length,
      criticalCount: critical.length,
      warningCount: warning.length,
      estimatedCost,
    };
  }, [rows]);

  const handleExportReport = () => {
    if (rows.length === 0) return;

    const headers = [
      "Line",
      "Designator",
      "Input_MPN",
      "Quantity",
      "Match_Status",
      "Manufacturer",
      "LifecycleStatus",
      "RoHS",
      "RiskScore",
      "LeadTimeWeeks",
      "StockCount",
      "UnitPrice_USD",
      "ExtendedPrice_USD",
      "Recommended_CrossReferences",
    ];

    const csvRows = rows.map((r) => {
      const p = r.matchedPart;
      return [
        r.lineNumber,
        r.designator,
        r.inputMpn,
        r.quantity,
        p ? "Matched" : "Not Found",
        p ? p.Manufacturer : r.inputMfg || "-",
        r.status,
        p ? p.RoHS : "-",
        p ? p.RiskScore : "-",
        p ? p.LeadTimeWeeks : "-",
        p ? p.StockCount : "-",
        p ? p.UnitPrice : "-",
        p ? (p.UnitPrice * r.quantity).toFixed(3) : "-",
        p
          ? p.CrossReferences.map(
              (x) => `${x.mpn} (${x.manufacturer} - ${x.matchType})`
            ).join("; ")
          : "-",
      ];
    });

    const csvContent = [headers, ...csvRows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "supplyspec-bom-risk-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      {/* Top Navy Banner */}
      <section className="border-b border-navy-800 bg-navy-900 px-4 py-8 text-white sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              BOM Risk &amp; Obsolescence Analyzer
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
              BOM Manager
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Tải lên file BOM Excel (.xlsx, .xls) hoặc .csv để tự động đối
              chiếu MPN, phát hiện linh kiện EOL/Obsolete và gợi ý mã thay thế.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-500 bg-navy-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-blue-400 hover:bg-navy-700"
            >
              <Upload className="h-4 w-4 text-blue-300" />
              Tải lên Excel / CSV
            </button>

            <button
              type="button"
              onClick={handleUseSampleBom}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500"
            >
              <Sparkles className="h-4 w-4" />
              Dùng BOM mẫu
            </button>

            {rows.length > 0 && (
              <button
                type="button"
                onClick={handleExportReport}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                Export Report
              </button>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="ml-4 text-xs font-semibold underline"
            >
              Đóng
            </button>
          </div>
        )}
        {isParsing && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
            Đang phân tích file BOM...
          </div>
        )}
        {isLookingUpLive && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800">
            Đang tra cứu dữ liệu thực tế từ API ({activeProviders.join(", ")})...
          </div>
        )}
        {activeProviders.length > 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800">
            <span>
              <strong>Live API đã kết nối:</strong>{" "}
              {activeProviders.join(" • ")}
            </span>
            <span>Tự động tra cứu cho các MPN ngoài CSDL mẫu</span>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-800">
            <span>
              <strong>Chế độ Offline (20 MPN mẫu):</strong> Chưa phát hiện API
              Key (Mouser / DigiKey / Nexar / element14) trong Environment
              Variables trên Vercel.
            </span>
          </div>
        )}
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-50 text-navy-900">
              <FileSpreadsheet className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-navy-900">
              Chưa có dữ liệu BOM để phân tích
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Chọn file Excel (<code className="font-mono text-xs">.xlsx</code>,{" "}
              <code className="font-mono text-xs">.xls</code>) hoặc{" "}
              <code className="font-mono text-xs">.csv</code> có cột{" "}
              <code className="font-mono text-xs font-semibold">MPN</code> (tùy
              chọn{" "}
              <code className="font-mono text-xs">Designator</code>,{" "}
              <code className="font-mono text-xs">Quantity</code>) hoặc dùng
              ngay BOM mẫu của hệ thống.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" />
                Chọn file Excel / CSV từ máy
              </button>
              <button
                type="button"
                onClick={handleUseSampleBom}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
              >
                <Sparkles className="h-4 w-4 text-blue-300" />
                Dùng BOM mẫu để test ngay
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Column Mapping Selector */}
            {sheet && mapping && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-900">
                    <Columns3 className="h-4 w-4 text-blue-600" />
                    <span>Ánh xạ cột BOM (Column Mapping):</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-semibold text-slate-600">
                        Cột MPN *
                      </span>
                      <select
                        value={mapping.mpnCol}
                        onChange={(e) =>
                          setMapping({
                            ...mapping,
                            mpnCol: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-blue-500 focus:outline-none"
                      >
                        {sheet.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-semibold text-slate-600">
                        Cột Hãng (Mfg)
                      </span>
                      <select
                        value={mapping.mfgCol}
                        onChange={(e) =>
                          setMapping({
                            ...mapping,
                            mfgCol: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                      >
                        <option value={-1}>-- Không chọn --</option>
                        {sheet.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-semibold text-slate-600">
                        Cột Designator
                      </span>
                      <select
                        value={mapping.designatorCol}
                        onChange={(e) =>
                          setMapping({
                            ...mapping,
                            designatorCol: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                      >
                        <option value={-1}>-- Không chọn --</option>
                        {sheet.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-semibold text-slate-600">
                        Cột Quantity
                      </span>
                      <select
                        value={mapping.qtyCol}
                        onChange={(e) =>
                          setMapping({
                            ...mapping,
                            qtyCol: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                      >
                        <option value={-1}>-- Mặc định 1 --</option>
                        {sheet.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Top Report Grid: Pie Chart + Summary Stats */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <BomLifecyclePieChart rows={rows} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tệp BOM đang phân tích
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="mt-2 truncate font-mono text-sm font-bold text-navy-900">
                    {fileName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Khớp {summary.matchedCount}/{summary.totalLines} mã trong
                    CSDL
                  </p>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50/50 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-red-700">
                      Cảnh báo EOL / Obsolete
                    </span>
                    <AlertOctagon className="h-4 w-4 text-red-600" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-red-700">
                    {summary.criticalCount}
                  </p>
                  <p className="mt-1 text-xs text-red-600">
                    Cần thay thế ngay lập tức ({summary.warningCount} mã NRND)
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Chi phí BOM ước tính (1 board)
                      </span>
                      <p className="mt-1 font-mono text-2xl font-bold text-navy-900">
                        ${summary.estimatedCost.toFixed(2)} USD
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportReport}
                      className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export Report (.CSV)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed BOM Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <h2 className="text-sm font-bold text-navy-900">
                  Bảng phân tích chi tiết từng dòng linh kiện
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Designator</th>
                      <th className="px-4 py-3">MPN</th>
                      <th className="px-4 py-3 text-center">Qty</th>
                      <th className="px-4 py-3">Hãng sản xuất</th>
                      <th className="px-4 py-3">Trạng thái vòng đời</th>
                      <th className="px-4 py-3">Risk Score</th>
                      <th className="px-4 py-3 text-right">Đơn giá</th>
                      <th className="px-4 py-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {rows.map((row) => {
                      const isCritical =
                        row.status === "EOL" || row.status === "Obsolete";
                      const part = row.matchedPart;

                      return (
                        <tr
                          key={`${row.lineNumber}-${row.inputMpn}`}
                          className={
                            isCritical
                              ? "border-l-4 border-l-red-600 bg-red-50/80 hover:bg-red-100/60"
                              : "hover:bg-slate-50"
                          }
                        >
                          <td className="px-4 py-3.5 text-xs font-medium text-slate-500 tabular-nums">
                            {row.lineNumber}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                            {row.designator}
                          </td>
                          <td className="px-4 py-3.5">
                            {part ? (
                              <Link
                                href={`/part/${encodeURIComponent(part.MPN)}`}
                                className={`font-mono text-sm font-bold hover:underline ${
                                  isCritical ? "text-red-800" : "text-blue-700"
                                }`}
                              >
                                {row.inputMpn}
                              </Link>
                            ) : (
                              <span className="font-mono text-sm font-semibold text-slate-500">
                                {row.inputMpn}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-slate-700">
                            {row.quantity}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            {part
                              ? part.Manufacturer
                              : row.inputMfg || "Không có trong CSDL"}
                          </td>
                          <td className="px-4 py-3.5">
                            {part ? (
                              <LifecycleBadge status={part.LifecycleStatus} />
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                <HelpCircle className="h-3.5 w-3.5" />
                                Not Found
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {part ? (
                              <RiskBadge score={part.RiskScore} />
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                            {part
                              ? `$${part.UnitPrice.toFixed(
                                  part.UnitPrice < 0.1 ? 3 : 2
                                )}`
                              : "—"}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {part ? (
                              <button
                                type="button"
                                onClick={() => setSelectedPart(part)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                  isCritical
                                    ? "bg-red-600 text-white shadow-sm hover:bg-red-700"
                                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <GitCompare className="h-3.5 w-3.5" />
                                Xem mã thay thế ({part.CrossReferences.length})
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Chưa hỗ trợ
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      <PartDetailDrawer
        part={selectedPart}
        onClose={() => setSelectedPart(null)}
      />
    </div>
  );
}
```