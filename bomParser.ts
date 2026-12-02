import * as XLSX from "xlsx";
import { mockParts } from "@/data/mockParts";
import { ElectronicPart, LifecycleStatus } from "@/types/part";

export interface BomColumnMapping {
  mpnCol: number;
  designatorCol: number; // -1 if none
  qtyCol: number; // -1 if none
  mfgCol: number; // -1 if none
}

export interface ParsedBomSheet {
  headers: string[];
  dataRows: string[][];
  mapping: BomColumnMapping;
}

export interface BomAnalysisRow {
  lineNumber: number;
  designator: string;
  inputMpn: string;
  inputMfg: string;
  quantity: number;
  matchedPart: ElectronicPart | null;
  status: LifecycleStatus | "Not Found";
}

export const SAMPLE_BOM_CSV = `Designator,MPN,Quantity
U1,STM32F407VGT6,1
U2,TPS54331DR,2
U3,ATMEGA328P-AU,1
U4,DS1307Z+,1
U5,MC68HC908QY4CP,1
U6,FT232RL-REEL,1
C1-C12,GRM188R71C104KA01D,12
R1-R8,RC0603FR-0710KL,8
U7,LM358DR,2
J1,CUSTOM-CONN-01,1`;

const INTERNAL_PN_EXCLUSIONS = [
  "internal",
  "company",
  "customer",
  "client",
  "erp",
  "sap",
  "agile",
  "oracle",
  "house",
  "noi bo",
  "nội bộ",
];

const DESIGNATOR_KEYWORDS = [
  "designator",
  "refdes",
  "ref des",
  "reference",
  "ref",
];

const QTY_KEYWORDS = ["quantity", "qty", "count", "so luong", "số lượng"];

const MFG_KEYWORDS = [
  "manufacturer",
  "mfg name",
  "mfr name",
  "mfg",
  "mfr",
  "brand",
  "hang san xuat",
  "hãng",
];

function scoreMpnHeader(header: string): number {
  const norm = header.toLowerCase().replace(/\s+/g, " ").trim();
  if (!norm) return 0;

  const isExcluded = INTERNAL_PN_EXCLUSIONS.some((ex) => norm.includes(ex));
  if (isExcluded) {
    // Only use as very last resort
    return norm.includes("part") ? 5 : 0;
  }

  if (
    norm === "mpn" ||
    norm === "mfg part number" ||
    norm === "mfg p/n" ||
    norm === "mfg pn" ||
    norm === "mfr part number" ||
    norm === "mfr p/n" ||
    norm === "mfr pn" ||
    norm === "manufacturer part number" ||
    norm === "manufacturer p/n"
  ) {
    return 100;
  }

  if (
    norm.includes("mpn") ||
    ((norm.includes("mfg") ||
      norm.includes("mfr") ||
      norm.includes("manufacturer")) &&
      (norm.includes("part") || norm.includes("p/n") || norm.includes("pn")))
  ) {
    return 85;
  }

  if (
    norm === "part number" ||
    norm === "part_number" ||
    norm === "partnumber" ||
    norm === "part no" ||
    norm === "part #" ||
    norm === "p/n" ||
    norm === "ma linh kien" ||
    norm === "mã linh kiện"
  ) {
    return 40;
  }

  if (norm.includes("part number") || norm.includes("part no")) {
    return 25;
  }

  return 0;
}

function matchKeyword(cell: string, keywords: string[]): boolean {
  const norm = cell.toLowerCase().replace(/\s+/g, " ").trim();
  if (!norm) return false;
  return keywords.some((kw) => norm === kw || norm.includes(kw));
}

export function detectBomSheet(matrix: string[][]): ParsedBomSheet | null {
  const cleaned = matrix
    .map((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (cleaned.length === 0) return null;

  let bestHeaderRowIdx = -1;
  let bestMpnCol = -1;
  let bestMpnScore = 0;

  const scanLimit = Math.min(cleaned.length, 25);
  for (let r = 0; r < scanLimit; r++) {
    const row = cleaned[r];
    for (let c = 0; c < row.length; c++) {
      const score = scoreMpnHeader(row[c]);
      if (score > bestMpnScore) {
        bestMpnScore = score;
        bestHeaderRowIdx = r;
        bestMpnCol = c;
      }
    }
  }

  const hasExplicitHeader = bestHeaderRowIdx !== -1 && bestMpnScore > 0;
  const headerRow = hasExplicitHeader
    ? cleaned[bestHeaderRowIdx]
    : cleaned[0].map((_, idx) => `Cột ${idx + 1}`);
  const dataRows = hasExplicitHeader
    ? cleaned.slice(bestHeaderRowIdx + 1)
    : cleaned;

  if (dataRows.length === 0) return null;

  const mpnCol =
    bestMpnCol !== -1
      ? bestMpnCol
      : Math.max(
          0,
          dataRows[0].findIndex((c) => c.length > 0)
        );

  const designatorCol = hasExplicitHeader
    ? headerRow.findIndex((c) => matchKeyword(c, DESIGNATOR_KEYWORDS))
    : -1;
  const qtyCol = hasExplicitHeader
    ? headerRow.findIndex((c) => matchKeyword(c, QTY_KEYWORDS))
    : -1;
  const mfgCol = hasExplicitHeader
    ? headerRow.findIndex(
        (c, idx) => idx !== mpnCol && matchKeyword(c, MFG_KEYWORDS)
      )
    : -1;

  return {
    headers: headerRow.map((h, i) => h || `Cột ${i + 1}`),
    dataRows,
    mapping: {
      mpnCol,
      designatorCol,
      qtyCol,
      mfgCol,
    },
  };
}

export function analyzeBomWithMapping(
  sheet: ParsedBomSheet,
  mapping: BomColumnMapping
): BomAnalysisRow[] {
  const partLookup = new Map<string, ElectronicPart>();
  for (const part of mockParts) {
    partLookup.set(part.MPN.toLowerCase(), part);
  }

  const rows: BomAnalysisRow[] = [];

  for (const cols of sheet.dataRows) {
    const rawMpn = (cols[mapping.mpnCol] ?? "").trim();
    if (!rawMpn) continue;

    const designator =
      mapping.designatorCol !== -1
        ? (cols[mapping.designatorCol] ?? "-") || "-"
        : "-";
    const inputMfg =
      mapping.mfgCol !== -1 ? (cols[mapping.mfgCol] ?? "").trim() : "";
    const rawQty = mapping.qtyCol !== -1 ? Number(cols[mapping.qtyCol]) : 1;
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;

    const matchedPart = partLookup.get(rawMpn.toLowerCase()) ?? null;

    rows.push({
      lineNumber: rows.length + 1,
      designator,
      inputMpn: rawMpn,
      inputMfg,
      quantity,
      matchedPart,
      status: matchedPart ? matchedPart.LifecycleStatus : "Not Found",
    });
  }

  return rows;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(headerLine: string): string {
  const commaCount = (headerLine.match(/,/g) ?? []).length;
  const semiCount = (headerLine.match(/;/g) ?? []).length;
  const tabCount = (headerLine.match(/\t/g) ?? []).length;
  if (tabCount > commaCount && tabCount >= semiCount) return "\t";
  if (semiCount > commaCount) return ";";
  return ",";
}

export function parseBomCsvSheet(csvText: string): ParsedBomSheet | null {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return null;

  const delimiter = detectDelimiter(lines[0]);
  const matrix = lines.map((line) => splitDelimitedLine(line, delimiter));
  return detectBomSheet(matrix);
}

export function parseBomCsv(csvText: string): BomAnalysisRow[] {
  const sheet = parseBomCsvSheet(csvText);
  if (!sheet) return [];
  return analyzeBomWithMapping(sheet, sheet.mapping);
}

export async function parseBomFileToSheet(
  file: File
): Promise<ParsedBomSheet | null> {
  const lowerName = file.name.toLowerCase();
  const isExcel =
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".xls") ||
    lowerName.endsWith(".xlsm");

  if (isExcel) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
        header: 1,
        defval: "",
        raw: false,
      });
      const detected = detectBomSheet(matrix);
      if (detected && detected.dataRows.length > 0) {
        return detected;
      }
    }
    return null;
  }

  const text = await file.text();
  return parseBomCsvSheet(text);
}

export async function parseBomFile(file: File): Promise<BomAnalysisRow[]> {
  const sheet = await parseBomFileToSheet(file);
  if (!sheet) return [];
  return analyzeBomWithMapping(sheet, sheet.mapping);
}
