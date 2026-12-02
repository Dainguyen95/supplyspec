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
  const headerCols = splitDelimitedLine(lines[0], delimiter).map((h) =>
    h.toLowerCase().replace(/\s+/g, " ").trim()
  );

  const mpnIdx = headerCols.findIndex((h) =>
    [
      "mpn",
      "part number",
      "part_number",
      "partnumber",
      "part #",
      "mfr part",
      "mfr part number",
      "manufacturer part",
      "manufacturer part number",
      "ma linh kien",
      "mã linh kiện",
    ].includes(h)
  );
  const designatorIdx = headerCols.findIndex((h) =>
    ["designator", "refdes", "ref", "reference", "ref des"].includes(h)
  );
  const qtyIdx = headerCols.findIndex((h) =>
    ["quantity", "qty", "count", "so luong", "số lượng"].includes(h)
  );

  const hasHeader = mpnIdx !== -1 || designatorIdx !== -1 || qtyIdx !== -1;
  const resolvedMpnIdx = mpnIdx !== -1 ? mpnIdx : 0;
  const startRow = hasHeader ? 1 : 0;

  const partLookup = new Map<string, ElectronicPart>();
  for (const part of mockParts) {
    partLookup.set(part.MPN.toLowerCase(), part);
  }

  const rows: BomAnalysisRow[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitDelimitedLine(lines[i], delimiter);
    const rawMpn = (cols[resolvedMpnIdx] ?? "").trim();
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

export async function parseBomFile(file: File): Promise<BomAnalysisRow[]> {
  const lowerName = file.name.toLowerCase();
  const isExcel =
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".xls") ||
    lowerName.endsWith(".xlsm");

  if (isExcel) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return [];
    const sheet = workbook.Sheets[firstSheetName];
    const csvText = XLSX.utils.sheet_to_csv(sheet);
    return parseBomCsv(csvText);
  }

  const text = await file.text();
  return parseBomCsv(text);
}
