export type LifecycleStatus = "Active" | "NRND" | "EOL" | "Obsolete";

export type RoHSStatus = "Yes" | "No";

export type CrossRefMatchType =
  | "Pin-to-Pin"
  | "Form-Fit-Function"
  | "Functional Equivalent";

export interface CrossReference {
  mpn: string;
  manufacturer: string;
  matchType: CrossRefMatchType;
  lifecycleStatus: LifecycleStatus;
  notes?: string;
}

export interface ElectronicPart {
  MPN: string;
  Manufacturer: string;
  Category: string;
  Description: string;
  LifecycleStatus: LifecycleStatus;
  RoHS: RoHSStatus;
  LeadTimeWeeks: number;
  RiskScore: number; // 1 (Lowest Risk) - 10 (Highest Risk)
  StockCount: number;
  UnitPrice: number; // USD
  CrossReferences: CrossReference[];
  sourceProvider?: string;
  datasheetUrl?: string;
}
