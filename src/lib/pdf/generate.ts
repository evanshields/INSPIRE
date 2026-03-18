// ─── PDF Report Generator ────────────────────────────────────────────────────
// Master entry point: takes a report type and extracted data, returns a PDF Buffer.
// All 6 background reports use CRS/LexisNexis branding.

import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import type { CRSReportMeta } from "./crs-components";
import type {
  CriminalExtract,
  EvictionExtract,
  OFACExtract,
  WatchlistExtract,
  BankruptcyExtract,
  LienJudgmentExtract,
} from "@/lib/crs-extractors";

import { CriminalReport } from "./reports/criminal";
import { EvictionReport } from "./reports/eviction";
import { OFACReport } from "./reports/ofac";
import { WatchlistReport } from "./reports/watchlist";
import { BankruptcyReport } from "./reports/bankruptcy";
import { LienJudgmentReport } from "./reports/lien-judgment";

export type BackgroundProductType =
  | "criminal"
  | "eviction"
  | "ofac"
  | "global_watchlist"
  | "bankruptcy"
  | "lien_judgment";

const BACKGROUND_PRODUCTS = new Set<string>([
  "criminal",
  "eviction",
  "ofac",
  "global_watchlist",
  "bankruptcy",
  "lien_judgment",
]);

export function isBackgroundProduct(product: string): boolean {
  return BACKGROUND_PRODUCTS.has(product);
}

export interface GenerateReportMeta {
  subjectName: string;
  dealId: string;
  reportDate: string;
  maskedSSN?: string;
  address?: string;
  orderedBy?: string;
}

export async function generateBackgroundReport(
  reportType: BackgroundProductType,
  extractData: unknown,
  meta: GenerateReportMeta,
): Promise<Buffer> {
  const crsMeta: CRSReportMeta = {
    subjectName: meta.subjectName,
    dealId: meta.dealId,
    reportDate: meta.reportDate,
    maskedSSN: meta.maskedSSN || "*****",
    address: meta.address,
    orderedBy: meta.orderedBy || "TODD BILLINGS",
  };

  let element: React.ReactElement;

  switch (reportType) {
    case "criminal":
      element = React.createElement(CriminalReport, { data: extractData as CriminalExtract, meta: crsMeta });
      break;
    case "eviction":
      element = React.createElement(EvictionReport, { data: extractData as EvictionExtract, meta: crsMeta });
      break;
    case "lien_judgment":
      element = React.createElement(LienJudgmentReport, { data: extractData as LienJudgmentExtract, meta: crsMeta });
      break;
    case "ofac":
      element = React.createElement(OFACReport, { data: extractData as OFACExtract, meta: crsMeta });
      break;
    case "global_watchlist":
      element = React.createElement(WatchlistReport, { data: extractData as WatchlistExtract, meta: crsMeta });
      break;
    case "bankruptcy":
      element = React.createElement(BankruptcyReport, { data: extractData as BankruptcyExtract, meta: crsMeta });
      break;
    default:
      throw new Error(`Unknown background report type: ${reportType}`);
  }

  const buffer = await renderToBuffer(element);
  return Buffer.from(buffer);
}
