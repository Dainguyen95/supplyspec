import * as XLSX from "xlsx";
import { mockParts } from "@/data/mockParts";
import { ElectronicPart, LifecycleStatus } from "@/types/part";

export interface BomAnalysisRow {
  lineNumber: number;
  designator: string;
  inputMpn: string;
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

const MPN_HEADER_KEYWORDS = [
  "mpn",
  "part number",
  "part_number",
  "partnumber",
  "part no",
  "part #",
  "mfr part",
  "mfr. part",
  "mfr part number",
  "manufacturer part",
  "manufacturer p/n",
  "p/n",
  "ma linh kien",
  "mã linh kiện",
];

const DESIGNATOR_KEYWORDS = [
  "designator",
  "refdes",
  "ref des",
  "reference",
  "ref",
];

const QTY_KEYWORDS = [
  "quantity",
  "qty",
  "count",
  "so luong",
  "số lượng",
];

function matchHeaderColumn(cell: string, keywords: string[]): boolean {
  const norm = cell.toLowerCase().replace(/\s+/g, " ").trim();
  if (!norm) return false;
  return keywords.some((kw) => norm === kw || norm.includes(kw));
}

function parseMatrixRows(matrix: string[][]): BomAnalysisRow[] {
  const cleaned = matrix
    .map((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (cleaned.length === 0) return [];

  let headerRowIdx = -1;
  let mpnIdx = -1;
  let designatorIdx = -1;
  let qtyIdx = -1;

  const scanLimit = Math.min(cleaned.length, 25);
  for (let r = 0; r < scanLimit; r++) {
    const row = cleaned[r];
    const foundMpn = row.findIndex((c) =>
      matchHeaderColumn(c, MPN_HEADER_KEYWORDS)
    );
    if (foundMpn !== -1) {
      headerRowIdx = r;
      mpnIdx = foundMpn;
      designatorIdx = row.findIndex((c) =>
        matchHeaderColumn(c, DESIGNATOR_KEYWORDS)
      );
      qtyIdx = row.findIndex((c) => matchHeaderColumn(c, QTY_KEYWORDS));
      break;
    }
  }

  const startRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;
  if (mpnIdx === -1) {
    mpnIdx = cleaned[0].findIndex((c) => c.length > 0);
    if (mpnIdx === -1) mpnIdx = 0;
  }

  const partLookup = new Map<string, ElectronicPart>();
  for (const part of mockParts) {
    partLookup.set(part.MPN.toLowerCase(), part);
  }

  const rows: BomAnalysisRow[] = [];

  for (let i = startRow; i < cleaned.length; i++) {
    const cols = cleaned[i];
    const rawMpn = (cols[mpnIdx] ?? "").trim();
    if (!rawMpn) continue;

    const designator =
      designatorIdx !== -1 ? (cols[designatorIdx] ?? "-") || "-" : "-";
    const rawQty = qtyIdx !== -1 ? Number(cols[qtyIdx]) : 1;
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;

    const matchedPart = partLookup.get(rawMpn.toLowerCase()) ?? null;

    rows.push({
      lineNumber: rows.length + 1,
      designator,
      inputMpn: rawMpn,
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

export function parseBomCsv(csvText: string): BomAnalysisRow[] {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);
  const matrix = lines.map((line) => splitDelimitedLine(line, delimiter));
  return parseMatrixRows(matrix);
}

export async function parseBomFile(file: File): Promise<BomAnalysisRow[]> {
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
      const parsed = parseMatrixRows(matrix);
      if (parsed.length > 0) {
        return parsed;
      }
    }
    return [];
  }

  const text = await file.text();
  return parseBomCsv(text);
}
