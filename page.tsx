"use client";

import { useMemo, useState } from "react";
import { mockParts } from "@/data/mockParts";
import { ElectronicPart, LifecycleStatus } from "@/types/part";
import { Header } from "@/components/Header";
import { HeroSearch } from "@/components/HeroSearch";
import { KpiCards } from "@/components/KpiCards";
import { FilterSidebar, RiskLevel } from "@/components/FilterSidebar";
import { PartsTable, SortField } from "@/components/PartsTable";
import { PartDetailDrawer } from "@/components/PartDetailDrawer";
import { Download } from "lucide-react";

function getRiskLevel(score: number): RiskLevel {
  if (score >= 7) return "High";
  if (score >= 4) return "Medium";
  return "Low";
}

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [selectedManufacturers, setSelectedManufacturers] = useState<string[]>(
    []
  );
  const [selectedLifecycles, setSelectedLifecycles] = useState<
    LifecycleStatus[]
  >([]);
  const [selectedRiskLevels, setSelectedRiskLevels] = useState<RiskLevel[]>([]);
  const [sortField, setSortField] = useState<SortField>("RiskScore");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedPart, setSelectedPart] = useState<ElectronicPart | null>(null);
  const [liveParts, setLiveParts] = useState<ElectronicPart[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const allParts = useMemo(() => {
    const seen = new Set(mockParts.map((p) => p.MPN.toLowerCase()));
    const merged = [...mockParts];
    for (const lp of liveParts) {
      if (!seen.has(lp.MPN.toLowerCase())) {
        seen.add(lp.MPN.toLowerCase());
        merged.push(lp);
      }
    }
    return merged;
  }, [liveParts]);

  const manufacturers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const part of allParts) {
      counts.set(part.Manufacturer, (counts.get(part.Manufacturer) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [allParts]);

  const lifecycleCounts = useMemo(() => {
    const counts: Record<LifecycleStatus, number> = {
      Active: 0,
      NRND: 0,
      EOL: 0,
      Obsolete: 0,
    };
    for (const part of allParts) {
      counts[part.LifecycleStatus] += 1;
    }
    return counts;
  }, [allParts]);

  const filteredParts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = allParts.filter((part) => {
      if (
        selectedManufacturers.length > 0 &&
        !selectedManufacturers.includes(part.Manufacturer)
      ) {
        return false;
      }

      if (
        selectedLifecycles.length > 0 &&
        !selectedLifecycles.includes(part.LifecycleStatus)
      ) {
        return false;
      }

      if (
        selectedRiskLevels.length > 0 &&
        !selectedRiskLevels.includes(getRiskLevel(part.RiskScore))
      ) {
        return false;
      }

      if (!q) return true;

      const inMain =
        part.MPN.toLowerCase().includes(q) ||
        part.Manufacturer.toLowerCase().includes(q) ||
        part.Description.toLowerCase().includes(q) ||
        part.Category.toLowerCase().includes(q);

      const inCrossRef = part.CrossReferences.some(
        (xref) =>
          xref.mpn.toLowerCase().includes(q) ||
          xref.manufacturer.toLowerCase().includes(q)
      );

      return inMain || inCrossRef;
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sortField === "MPN") {
        cmp = a.MPN.localeCompare(b.MPN);
      } else {
        cmp = a[sortField] - b[sortField];
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [
    allParts,
    search,
    selectedManufacturers,
    selectedLifecycles,
    selectedRiskLevels,
    sortField,
    sortAsc,
  ]);

  const handleLiveLookup = async () => {
    const q = search.trim();
    if (!q || isSearchingLive) return;
    setIsSearchingLive(true);
    try {
      const res = await fetch(`/api/parts/lookup?mpn=${encodeURIComponent(q)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.part) {
        setLiveParts((prev) => [...prev, data.part]);
        setSelectedPart(data.part);
      }
    } finally {
      setIsSearchingLive(false);
    }
  };

  const toggleItem = <T,>(list: T[], item: T): T[] =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === "MPN");
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setSelectedManufacturers([]);
    setSelectedLifecycles([]);
    setSelectedRiskLevels([]);
  };

  const hasActiveFilters =
    search.trim().length > 0 ||
    selectedManufacturers.length > 0 ||
    selectedLifecycles.length > 0 ||
    selectedRiskLevels.length > 0;

  const handleExportCsv = () => {
    const headers = [
      "MPN",
      "Manufacturer",
      "Category",
      "LifecycleStatus",
      "RoHS",
      "LeadTimeWeeks",
      "RiskScore",
      "StockCount",
      "UnitPrice",
      "CrossReferences",
    ];
    const rows = filteredParts.map((p) => [
      p.MPN,
      p.Manufacturer,
      p.Category,
      p.LifecycleStatus,
      p.RoHS,
      p.LeadTimeWeeks,
      p.RiskScore,
      p.StockCount,
      p.UnitPrice,
      p.CrossReferences.map((x) => `${x.mpn} (${x.manufacturer})`).join("; "),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "supplyspec-bom-export.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <HeroSearch
        parts={mockParts}
        search={search}
        onSearchChange={setSearch}
        onSelectPart={setSelectedPart}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards parts={filteredParts} />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <FilterSidebar
            manufacturers={manufacturers}
            selectedManufacturers={selectedManufacturers}
            onToggleManufacturer={(mfr) =>
              setSelectedManufacturers((prev) => toggleItem(prev, mfr))
            }
            selectedLifecycles={selectedLifecycles}
            onToggleLifecycle={(status) =>
              setSelectedLifecycles((prev) => toggleItem(prev, status))
            }
            lifecycleCounts={lifecycleCounts}
            selectedRiskLevels={selectedRiskLevels}
            onToggleRiskLevel={(level) =>
              setSelectedRiskLevels((prev) => toggleItem(prev, level))
            }
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div className="text-sm text-slate-600">
                Hiển thị{" "}
                <span className="font-bold text-navy-900">
                  {filteredParts.length}
                </span>{" "}
                / {allParts.length} linh kiện
                {search && (
                  <span className="ml-1.5 text-xs text-slate-500">
                    cho từ khóa &ldquo;{search}&rdquo;
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {search.trim().length >= 3 && filteredParts.length === 0 && (
                  <button
                    type="button"
                    onClick={handleLiveLookup}
                    disabled={isSearchingLive}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
                  >
                    {isSearchingLive
                      ? "Đang tìm Live API..."
                      : `Tra cứu Live API: "${search.trim()}"`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-navy-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất BOM CSV ({filteredParts.length})
                </button>
              </div>
            </div>

            <PartsTable
              parts={filteredParts}
              selectedMpn={selectedPart?.MPN ?? null}
              onSelectPart={setSelectedPart}
              sortField={sortField}
              sortAsc={sortAsc}
              onSort={handleSort}
            />
          </div>
        </div>
      </main>

      <PartDetailDrawer
        part={selectedPart}
        onClose={() => setSelectedPart(null)}
      />
    </div>
  );
}
