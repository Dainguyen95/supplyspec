"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cpu, Database, FileSpreadsheet, Search } from "lucide-react";

export function Header() {
  const pathname = usePathname();
  const isBom = pathname?.startsWith("/bom");

  return (
    <header className="sticky top-0 z-30 border-b border-navy-800 bg-navy-900 text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 shadow-inner">
              <Cpu className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">
                  SupplySpec<span className="text-blue-400">.com</span>
                </span>
                <span className="hidden rounded border border-blue-400/30 bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200 sm:inline-block">
                  Engineering Suite
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-300 sm:block">
                Component Intelligence • Lifecycle &amp; Supply Chain Risk
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                !isBom
                  ? "bg-navy-700 text-white shadow-sm"
                  : "text-slate-300 hover:bg-navy-800 hover:text-white"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              Part Search
            </Link>
            <Link
              href="/bom"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isBom
                  ? "bg-navy-700 text-white shadow-sm"
                  : "text-slate-300 hover:bg-navy-800 hover:text-white"
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              BOM Manager
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-2 text-xs font-medium text-slate-300 md:flex">
          <Database className="h-3.5 w-3.5 text-blue-400" />
          <span>20 Verified MPNs</span>
        </div>
      </div>
    </header>
  );
}
