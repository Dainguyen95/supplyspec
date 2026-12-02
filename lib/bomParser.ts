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

function splitCsvLine(line: string): string[] {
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
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseBomCsv(csvText: string): BomAnalysisRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const headerCols = splitCsvLine(lines[0]).map((h) => h.toLowerCase());

  const mpnIdx = headerCols.findIndex((h) =>
    ["mpn", "part number", "part_number", "partnumber", "manufacturer part number"].includes(h)
  );
  const designatorIdx = headerCols.findIndex((h) =>
    ["designator", "refdes", "ref", "reference"].includes(h)
  );
  const qtyIdx = headerCols.findIndex((h) =>
    ["quantity", "qty", "count"].includes(h)
  );

  // If header has no explicit MPN column, assume first column is MPN and treat row 0 as header only if it looks like a header
  const hasHeader = mpnIdx !== -1;
  const resolvedMpnIdx = hasHeader ? mpnIdx : 0;
  const startRow = hasHeader ? 1 : 0;

  const partLookup = new Map<string, ElectronicPart>();
  for (const part of mockParts) {
    partLookup.set(part.MPN.toLowerCase(), part);
  }

  const rows: BomAnalysisRow[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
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
