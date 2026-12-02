import { ElectronicPart, LifecycleStatus } from "@/types/part";

interface TokenCache {
  token: string;
  expiresAt: number;
}

let digikeyTokenCache: TokenCache | null = null;
let nexarTokenCache: TokenCache | null = null;

function mapLifecycle(raw: string | undefined | null): LifecycleStatus {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("obsolete") || s.includes("discontinued")) return "Obsolete";
  if (s.includes("eol") || s.includes("end of life")) return "EOL";
  if (s.includes("nrnd") || s.includes("not recommended")) return "NRND";
  return "Active";
}

function parseLeadWeeks(raw: string | number | undefined | null): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.round(raw);
  const str = String(raw ?? "");
  const match = str.match(/\d+/);
  if (!match) return 8;
  const val = Number(match[0]);
  if (str.toLowerCase().includes("day")) return Math.max(1, Math.round(val / 7));
  return val;
}

function computeRisk(
  lifecycle: LifecycleStatus,
  stock: number,
  leadWeeks: number,
  rohs: "Yes" | "No"
): number {
  let score = 1;
  if (lifecycle === "Obsolete") score = 10;
  else if (lifecycle === "EOL") score = 8;
  else if (lifecycle === "NRND") score = 6;
  else {
    if (stock === 0) score += 3;
    if (leadWeeks >= 20) score += 2;
    else if (leadWeeks >= 12) score += 1;
  }
  if (rohs === "No") score = Math.min(10, score + 2);
  return Math.min(10, Math.max(1, score));
}

function parsePrice(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? "").replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

// 1. MOUSER SEARCH API v1
async function lookupMouser(mpn: string): Promise<ElectronicPart | null> {
  const apiKey = process.env.MOUSER_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://api.mouser.com/api/v1/search/partnumber?apiKey=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          SearchByPartRequest: {
            mouserPartNumber: mpn,
            partSearchOptions: "Exact",
          },
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const parts = data?.SearchResults?.Parts;
    if (!Array.isArray(parts) || parts.length === 0) return null;

    const p =
      parts.find(
        (item: { ManufacturerPartNumber?: string }) =>
          item.ManufacturerPartNumber?.toLowerCase() === mpn.toLowerCase()
      ) ?? parts[0];

    const lifecycle = mapLifecycle(p.LifecycleStatus);
    const stock = Number(String(p.AvailabilityInStock ?? "0").replace(/\D/g, "")) || 0;
    const leadWeeks = parseLeadWeeks(p.LeadTime);
    const rohs: "Yes" | "No" = String(p.ROHSStatus ?? "")
      .toLowerCase()
      .includes("non")
      ? "No"
      : "Yes";
    const unitPrice = parsePrice(p.PriceBreaks?.[0]?.Price);

    return {
      MPN: p.ManufacturerPartNumber || mpn,
      Manufacturer: p.Manufacturer || "Unknown",
      Category: p.Category || "Electronic Component",
      Description: p.Description || "Mouser Verified Component",
      LifecycleStatus: lifecycle,
      RoHS: rohs,
      LeadTimeWeeks: leadWeeks,
      RiskScore: computeRisk(lifecycle, stock, leadWeeks, rohs),
      StockCount: stock,
      UnitPrice: unitPrice,
      CrossReferences: [],
      sourceProvider: "Mouser",
      datasheetUrl: p.DataSheetUrl || undefined,
    };
  } catch {
    return null;
  }
}

// 2. ELEMENT14 / NEWARK / FARNELL API
async function lookupElement14(mpn: string): Promise<ElectronicPart | null> {
  const apiKey = process.env.ELEMENT14_API_KEY;
  if (!apiKey) return null;

  try {
    const url =
      `https://api.element14.com/catalog/products?term=manuPartNum:${encodeURIComponent(
        mpn
      )}` +
      `&storeInfo.id=www.newark.com&resultsSettings.offset=0&resultsSettings.numberOfResults=1` +
      `&resultsSettings.responseGroup=medium&callInfo.responseDataFormat=json&callInfo.apiKey=${encodeURIComponent(
        apiKey
      )}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json();
    const products = data?.manufacturerPartNumberSearchReturn?.products;
    if (!Array.isArray(products) || products.length === 0) return null;

    const p = products[0];
    const lifecycle = mapLifecycle(p.productStatus);
    const stock = Number(p.stock?.level ?? 0) || 0;
    const leadWeeks = 8;
    const rohs: "Yes" | "No" =
      String(p.rohsStatusCode ?? "").toUpperCase() === "NO" ? "No" : "Yes";
    const unitPrice = parsePrice(p.prices?.[0]?.cost);

    return {
      MPN: p.translatedManufacturerPartNumber || mpn,
      Manufacturer: p.vendorName || p.brandName || "Unknown",
      Category: "Electronic Component",
      Description: p.displayName || "element14 Verified Component",
      LifecycleStatus: lifecycle,
      RoHS: rohs,
      LeadTimeWeeks: leadWeeks,
      RiskScore: computeRisk(lifecycle, stock, leadWeeks, rohs),
      StockCount: stock,
      UnitPrice: unitPrice,
      CrossReferences: [],
      sourceProvider: "element14",
      datasheetUrl: p.datasheets?.[0]?.url || undefined,
    };
  } catch {
    return null;
  }
}

// 3. DIGIKEY PRODUCT INFORMATION v4 API
async function getDigiKeyToken(): Promise<string | null> {
  const clientId = process.env.DIGIKEY_CLIENT_ID;
  const clientSecret = process.env.DIGIKEY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (digikeyTokenCache && digikeyTokenCache.expiresAt > Date.now() + 30000) {
    return digikeyTokenCache.token;
  }

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    });

    const res = await fetch("https://api.digikey.com/v1/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.access_token) return null;

    digikeyTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + (Number(data.expires_in) || 600) * 1000,
    };
    return digikeyTokenCache.token;
  } catch {
    return null;
  }
}

async function lookupDigiKey(mpn: string): Promise<ElectronicPart | null> {
  const clientId = process.env.DIGIKEY_CLIENT_ID;
  const token = await getDigiKeyToken();
  if (!clientId || !token) return null;

  try {
    const res = await fetch(
      "https://api.digikey.com/products/v4/search/keyword",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "X-DIGIKEY-Client-Id": clientId,
        },
        body: JSON.stringify({ Keywords: mpn, Limit: 3 }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const products = data?.Products;
    if (!Array.isArray(products) || products.length === 0) return null;

    const p =
      products.find(
        (item: { ManufacturerProductNumber?: string }) =>
          item.ManufacturerProductNumber?.toLowerCase() === mpn.toLowerCase()
      ) ?? products[0];

    const lifecycle = mapLifecycle(p.ProductStatus?.Status);
    const stock = Number(p.QuantityAvailable ?? 0) || 0;
    const leadWeeks = parseLeadWeeks(p.ManufacturerLeadWeeks);
    const rohs: "Yes" | "No" = String(p.Classifications?.RoHSStatus ?? "")
      .toLowerCase()
      .includes("non")
      ? "No"
      : "Yes";
    const unitPrice = parsePrice(p.UnitPrice);

    return {
      MPN: p.ManufacturerProductNumber || mpn,
      Manufacturer: p.Manufacturer?.Name || "Unknown",
      Category: p.Category?.Name || "Electronic Component",
      Description:
        p.Description?.ProductDescription ||
        p.Description?.DetailedDescription ||
        "DigiKey Verified Component",
      LifecycleStatus: lifecycle,
      RoHS: rohs,
      LeadTimeWeeks: leadWeeks,
      RiskScore: computeRisk(lifecycle, stock, leadWeeks, rohs),
      StockCount: stock,
      UnitPrice: unitPrice,
      CrossReferences: [],
      sourceProvider: "DigiKey",
      datasheetUrl: p.DatasheetUrl || undefined,
    };
  } catch {
    return null;
  }
}

// 4. NEXAR / OCTOPART GRAPHQL API
async function getNexarToken(): Promise<string | null> {
  const clientId = process.env.NEXAR_CLIENT_ID;
  const clientSecret = process.env.NEXAR_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (nexarTokenCache && nexarTokenCache.expiresAt > Date.now() + 30000) {
    return nexarTokenCache.token;
  }

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    });

    const res = await fetch("https://identity.nexar.com/connect/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.access_token) return null;

    nexarTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    };
    return nexarTokenCache.token;
  } catch {
    return null;
  }
}

async function lookupNexar(mpn: string): Promise<ElectronicPart | null> {
  const token = await getNexarToken();
  if (!token) return null;

  const query = `
    query SearchMpn($q: String!) {
      supSearchMpn(q: $q, limit: 1) {
        results {
          part {
            mpn
            shortDescription
            manufacturer { name }
            category { name }
            bestDatasheet { url }
            sellers(authorizedOnly: true) {
              offers {
                inventoryLevel
                prices { price }
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://api.nexar.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables: { q: mpn } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const part = data?.data?.supSearchMpn?.results?.[0]?.part;
    if (!part) return null;

    let totalStock = 0;
    let lowestPrice = 0;
    for (const seller of part.sellers ?? []) {
      for (const offer of seller.offers ?? []) {
        totalStock += Number(offer.inventoryLevel ?? 0);
        const p = parsePrice(offer.prices?.[0]?.price);
        if (p > 0 && (lowestPrice === 0 || p < lowestPrice)) {
          lowestPrice = p;
        }
      }
    }

    return {
      MPN: part.mpn || mpn,
      Manufacturer: part.manufacturer?.name || "Unknown",
      Category: part.category?.name || "Electronic Component",
      Description: part.shortDescription || "Nexar / Octopart Verified Component",
      LifecycleStatus: "Active",
      RoHS: "Yes",
      LeadTimeWeeks: 8,
      RiskScore: computeRisk("Active", totalStock, 8, "Yes"),
      StockCount: totalStock,
      UnitPrice: lowestPrice,
      CrossReferences: [],
      sourceProvider: "Nexar/Octopart",
      datasheetUrl: part.bestDatasheet?.url || undefined,
    };
  } catch {
    return null;
  }
}

export function getActiveProviders(): string[] {
  const active: string[] = [];
  if (process.env.MOUSER_API_KEY) active.push("Mouser");
  if (process.env.DIGIKEY_CLIENT_ID && process.env.DIGIKEY_CLIENT_SECRET)
    active.push("DigiKey");
  if (process.env.NEXAR_CLIENT_ID && process.env.NEXAR_CLIENT_SECRET)
    active.push("Nexar/Octopart");
  if (process.env.ELEMENT14_API_KEY) active.push("element14");
  return active;
}

export async function lookupPartAcrossProviders(
  mpn: string
): Promise<ElectronicPart | null> {
  // Query configured providers in priority order; return first valid match
  const providers = [
    lookupMouser,
    lookupDigiKey,
    lookupNexar,
    lookupElement14,
  ];

  for (const fn of providers) {
    const result = await fn(mpn);
    if (result) return result;
  }

  return null;
}
