"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ElectronicPart } from "@/types/part";
import { LifecycleBadge } from "./LifecycleBadge";
import { Search, X, ArrowUpRight, Sparkles } from "lucide-react";

interface HeroSearchProps {
  parts: ElectronicPart[];
  search: string;
  onSearchChange: (value: string) => void;
  onSelectPart: (part: ElectronicPart) => void;
}

const QUICK_QUERIES = ["STM32", "Murata", "Texas Instruments", "DS1307Z+", "NRND"];

export function HeroSearch({
  parts,
  search,
  onSearchChange,
  onSelectPart,
}: HeroSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return parts
      .filter(
        (p) =>
          p.MPN.toLowerCase().includes(q) ||
          p.Manufacturer.toLowerCase().includes(q) ||
          p.Description.toLowerCase().includes(q) ||
          p.LifecycleStatus.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [parts, search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const chosen = suggestions[activeIndex];
      onSearchChange(chosen.MPN);
      onSelectPart(chosen);
      setIsOpen(false);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <section className="border-b border-slate-200 bg-gradient-to-b from-navy-900 via-navy-800 to-navy-900 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
          <Sparkles className="h-3.5 w-3.5 text-blue-300" />
          Hardware Engineering Component Intelligence
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Tra cứu linh kiện, Vòng đời &amp; Rủi ro chuỗi cung ứng
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Tìm kiếm nhanh theo mã MPN, hãng sản xuất hoặc thông số kỹ thuật để
          kiểm tra trạng thái Lifecycle, RoHS và mã thay thế tương đương.
        </p>

        {/* Centered Large Search Input with Autocomplete */}
        <div ref={containerRef} className="relative mx-auto mt-6 max-w-3xl text-left">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={search}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsOpen(true);
                setActiveIndex(-1);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Nhập MPN, hãng sản xuất hoặc mô tả (VD: STM32F407, Murata 0603, Buck Converter)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-11 text-sm text-slate-900 shadow-lg placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20 sm:text-base"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange("");
                  setActiveIndex(-1);
                }}
                className="absolute right-3.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {isOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Gợi ý phù hợp ({suggestions.length})
              </div>
              <ul className="divide-y divide-slate-100">
                {suggestions.map((item, idx) => (
                  <li key={item.MPN}>
                    <button
                      type="button"
                      onClick={() => {
                        onSearchChange(item.MPN);
                        onSelectPart(item);
                        setIsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                        idx === activeIndex
                          ? "bg-blue-50"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-navy-900">
                            {item.MPN}
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            • {item.Manufacturer}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.Description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <LifecycleBadge status={item.LifecycleStatus} />
                        <ArrowUpRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Quick Search Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-400">Gợi ý nhanh:</span>
          {QUICK_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                onSearchChange(q);
                setIsOpen(false);
              }}
              className="rounded-md border border-slate-600/60 bg-navy-800/80 px-2.5 py-1 text-slate-200 transition hover:border-blue-400 hover:bg-navy-700 hover:text-white"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
