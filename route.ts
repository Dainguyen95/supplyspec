import { NextRequest, NextResponse } from "next/server";
import { mockParts } from "@/data/mockParts";
import {
  getActiveProviders,
  lookupPartAcrossProviders,
} from "@/lib/livePartLookup";
import { ElectronicPart } from "@/types/part";

const localMap = new Map<string, ElectronicPart>();
for (const part of mockParts) {
  localMap.set(part.MPN.toLowerCase(), { ...part, sourceProvider: "Local DB" });
}

export async function GET(req: NextRequest) {
  const mpn = req.nextUrl.searchParams.get("mpn")?.trim();
  const activeProviders = getActiveProviders();

  if (!mpn) {
    return NextResponse.json({ activeProviders, part: null });
  }

  const local = localMap.get(mpn.toLowerCase());
  if (local) {
    return NextResponse.json({ activeProviders, part: local });
  }

  if (activeProviders.length === 0) {
    return NextResponse.json({ activeProviders, part: null });
  }

  const live = await lookupPartAcrossProviders(mpn);
  return NextResponse.json({ activeProviders, part: live });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMpns: unknown = body?.mpns;
    const activeProviders = getActiveProviders();

    if (!Array.isArray(rawMpns)) {
      return NextResponse.json(
        { error: "mpns array is required" },
        { status: 400 }
      );
    }

    const uniqueMpns = Array.from(
      new Set(
        rawMpns
          .map((m) => String(m ?? "").trim())
          .filter((m) => m.length > 0)
      )
    ).slice(0, 50); // Cap per-request batch size

    const results: Record<string, ElectronicPart> = {};
    const toFetch: string[] = [];

    for (const mpn of uniqueMpns) {
      const local = localMap.get(mpn.toLowerCase());
      if (local) {
        results[mpn.toLowerCase()] = local;
      } else {
        toFetch.push(mpn);
      }
    }

    if (activeProviders.length > 0 && toFetch.length > 0) {
      const CONCURRENCY = 5;
      for (let i = 0; i < toFetch.length; i += CONCURRENCY) {
        const chunk = toFetch.slice(i, i + CONCURRENCY);
        const fetched = await Promise.all(
          chunk.map(async (mpn) => ({
            mpn,
            part: await lookupPartAcrossProviders(mpn),
          }))
        );
        for (const item of fetched) {
          if (item.part) {
            results[item.mpn.toLowerCase()] = item.part;
          }
        }
      }
    }

    return NextResponse.json({ activeProviders, results });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
