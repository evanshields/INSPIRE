// ─── CRS Report Data Extractors ───────────────────────────────────────────────
// Pulls structured, human-readable data from raw CRS API responses.
// Used by the vendor order flow to populate vendorReports.metadata and deals.creditScores/backgroundFlags.

// ─── Types ───────────────────────────────────────────────────────────────────

export interface CreditScoreExtract {
  bureau: string;
  score: number | null;
  scoreModel: string;
  factors: { code: string; description?: string }[];
  tradelines: number;
  collections: number;
  publicRecords: number;
  inquiries: number;
  late30: number;
  late60: number;
  late90: number;
  totalBalance: number;
  oldestAccount?: string;
  pulledAt: string;
}

export interface CriminalExtract {
  hitCount: number;
  candidates: {
    name: string;
    category: string;
    source: string;
    offenses: { description: string; disposition?: string; date?: string }[];
  }[];
  pulledAt: string;
}

export interface EvictionExtract {
  hitCount: number;
  records: {
    name: string;
    address: string;
    court: string;
    filingDate: string;
    noticeType: string;
    judgmentAmount?: string;
    judgmentFor?: string;
  }[];
  pulledAt: string;
}

export interface OFACExtract {
  matchCount: number;
  matches: {
    partyName: string;
    dataSource: string;
    matchScore: number;
    remarks: string[];
  }[];
  clear: boolean;
  pulledAt: string;
}

export interface WatchlistExtract {
  matchCount: number;
  matches: {
    partyName: string;
    dataSource: string;
    matchScore: number;
  }[];
  clear: boolean;
  pulledAt: string;
}

export interface BankruptcyExtract {
  recordCount: number;
  records: {
    chapter: string;
    caseNumber: string;
    courtName: string;
    filingDate: string;
    filingStatus: string;
    filerType: string;
    debtorName: string;
  }[];
  pulledAt: string;
}

export interface LienJudgmentExtract {
  recordCount: number;
  totalAmount: number;
  records: {
    type: string;
    amount: string;
    caseNumber: string;
    filingDate: string;
    filingState: string;
    creditor: string;
    status?: string;
  }[];
  pulledAt: string;
}

export interface PitchPointExtract {
  product: "blj" | "foreclosure" | "property";
  status: string;
  statusDescription: string;
  hasPdf: boolean;
  transactionId: string;
  messageCount: number;
  messages: { code: string; description: string }[];
  pulledAt: string;
}

export type ExtractedMetadata =
  | { type: "equifax_credit"; extract: CreditScoreExtract }
  | { type: "experian_credit"; extract: CreditScoreExtract }
  | { type: "transunion_credit"; extract: CreditScoreExtract }
  | { type: "tri_merge_credit"; extract: { equifax: CreditScoreExtract; experian: CreditScoreExtract; transunion: CreditScoreExtract } }
  | { type: "criminal"; extract: CriminalExtract }
  | { type: "eviction"; extract: EvictionExtract }
  | { type: "ofac"; extract: OFACExtract }
  | { type: "global_watchlist"; extract: WatchlistExtract }
  | { type: "bankruptcy"; extract: BankruptcyExtract }
  | { type: "lien_judgment"; extract: LienJudgmentExtract }
  | { type: "pitchpoint_blj"; extract: PitchPointExtract }
  | { type: "pitchpoint_foreclosure"; extract: PitchPointExtract }
  | { type: "pitchpoint_property"; extract: PitchPointExtract }
  | { type: string; extract: Record<string, unknown> };

// ─── Equifax Extractor ───────────────────────────────────────────────────────

export function extractEquifax(response: Record<string, unknown>): CreditScoreExtract {
  const data = (response.data as Record<string, unknown>)?.data as Record<string, unknown> || response.data as Record<string, unknown> || {};
  const models = (data.models || []) as Record<string, unknown>[];
  const trades = (data.trades || []) as Record<string, unknown>[];
  const inquiries = (data.inquiries || []) as Record<string, unknown>[];
  const bankruptcies = (data.bankruptcies || []) as Record<string, unknown>[];

  const scoreModel = models[0];
  const score = scoreModel ? Number(scoreModel.score) || null : null;
  const factors = ((scoreModel?.reasons || []) as Record<string, string>[]).map(r => ({
    code: r.code || "",
    description: r.description || "",
  }));

  let totalBalance = 0;
  let late30 = 0, late60 = 0, late90 = 0;
  let oldestDate = "";

  for (const t of trades) {
    totalBalance += Number(t.balance) || 0;
    late30 += Number(t.thirtyDayCounter) || 0;
    late60 += Number(t.sixtyDayCounter) || 0;
    late90 += Number(t.ninetyDayCounter) || 0;
    const opened = t.dateOpened as string;
    if (opened && (!oldestDate || opened < oldestDate)) oldestDate = opened;
  }

  return {
    bureau: "Equifax",
    score,
    scoreModel: (scoreModel?.modelNumber as string) || "FICO 9",
    factors,
    tradelines: trades.length,
    collections: 0,
    publicRecords: bankruptcies.length,
    inquiries: inquiries.length,
    late30, late60, late90,
    totalBalance,
    oldestAccount: oldestDate || undefined,
    pulledAt: new Date().toISOString(),
  };
}

// ─── Experian Extractor ──────────────────────────────────────────────────────

export function extractExperian(response: Record<string, unknown>): CreditScoreExtract {
  const data = response.data as Record<string, unknown> || {};
  const riskModels = (data.riskModel || []) as Record<string, unknown>[];
  const tradelines = (data.tradeline || []) as Record<string, unknown>[];
  const inquiries = (data.inquiry || []) as Record<string, unknown>[];
  const publicRecords = (data.publicRecord || []) as Record<string, unknown>[];

  const riskModel = riskModels[0];
  const rawScore = riskModel?.score as string;
  const score = rawScore ? parseInt(rawScore, 10) || null : null;
  const factors = ((riskModel?.scoreFactors || []) as Record<string, string>[]).map(f => ({
    code: f.code || "",
    description: f.description || "",
  }));

  let totalBalance = 0;
  let late30 = 0, late60 = 0, late90 = 0;
  let oldestDate = "";

  for (const t of tradelines) {
    totalBalance += parseInt(t.balanceAmount as string, 10) || 0;
    late30 += parseInt(t.delinquencies30Days as string, 10) || 0;
    late60 += parseInt(t.delinquencies60Days as string, 10) || 0;
    late90 += parseInt(t.delinquencies90to180Days as string, 10) || 0;
    const opened = t.openDate as string;
    if (opened && (!oldestDate || opened < oldestDate)) oldestDate = opened;
  }

  return {
    bureau: "Experian",
    score,
    scoreModel: (riskModel?.modelIndicator as string) === "F9" ? "FICO 9" : String(riskModel?.modelIndicator || "FICO 9"),
    factors,
    tradelines: tradelines.length,
    collections: 0,
    publicRecords: publicRecords.length,
    inquiries: inquiries.length,
    late30, late60, late90,
    totalBalance,
    oldestAccount: oldestDate || undefined,
    pulledAt: new Date().toISOString(),
  };
}

// ─── TransUnion Extractor ────────────────────────────────────────────────────

export function extractTransUnion(response: Record<string, unknown>): CreditScoreExtract {
  const data = response.data as Record<string, unknown> || {};
  const custom = data.custom as Record<string, unknown> || {};
  const credit = custom.credit as Record<string, unknown> || {};
  const trades = (credit.trades || []) as Record<string, unknown>[];
  const inquiries = (credit.inquiries || []) as Record<string, unknown>[];
  const collections = (credit.collections || []) as Record<string, unknown>[];
  const publicRecords = (credit.publicRecords || []) as Record<string, unknown>[];
  const addOnProducts = (data.addOnProducts || []) as Record<string, unknown>[];

  // Score is in addOnProducts -> scoreModel
  let score: number | null = null;
  let scoreFactors: { code: string; description?: string }[] = [];
  for (const product of addOnProducts) {
    const sm = product.scoreModel as Record<string, unknown>;
    if (sm?.score) {
      const scoreData = sm.score as Record<string, unknown>;
      const rawScore = scoreData.results as string;
      if (rawScore) score = parseInt(rawScore.replace(/[^0-9]/g, ""), 10) || null;
      const factorsData = scoreData.factors as Record<string, unknown>;
      const factorArr = (factorsData?.factors || []) as Record<string, string>[];
      scoreFactors = factorArr.map(f => ({ code: f.code || "", description: f.description || "" }));
    }
  }

  let totalBalance = 0;
  let late30 = 0, late60 = 0, late90 = 0;
  let oldestDate = "";

  for (const t of trades) {
    totalBalance += parseInt((t.currentBalance as string || "0").replace(/\D/g, ""), 10) || 0;
    const history = t.paymentHistory as Record<string, unknown>;
    const counters = history?.historicalCounters as Record<string, unknown>;
    if (counters) {
      late30 += Number(counters.late30DaysTotal) || 0;
      late60 += Number(counters.late60DaysTotal) || 0;
      late90 += Number(counters.late90DaysTotal) || 0;
    }
    const opened = t.dateOpened as Record<string, string>;
    const openedStr = opened?.value || "";
    if (openedStr && (!oldestDate || openedStr < oldestDate)) oldestDate = openedStr;
  }

  return {
    bureau: "TransUnion",
    score,
    scoreModel: "FICO 9",
    factors: scoreFactors,
    tradelines: trades.length,
    collections: collections.length,
    publicRecords: publicRecords.length,
    inquiries: inquiries.length,
    late30, late60, late90,
    totalBalance,
    oldestAccount: oldestDate || undefined,
    pulledAt: new Date().toISOString(),
  };
}

// ─── Criminal Extractor ──────────────────────────────────────────────────────

export function extractCriminal(response: Record<string, unknown>): CriminalExtract {
  const data = response.data as Record<string, unknown> || {};
  const cicCriminal = data.cicCriminal as Record<string, unknown> || {};
  const candidatesObj = cicCriminal.candidates as Record<string, unknown> || {};
  const candidateArr = (candidatesObj.candidate || []) as Record<string, unknown>[];

  return {
    hitCount: parseInt(candidatesObj.count as string, 10) || candidateArr.length,
    candidates: candidateArr.map(c => {
      const subject = c.subject as Record<string, string> || {};
      const offensesObj = c.offenses as Record<string, unknown> || {};
      const offenseArr = (offensesObj.offense || []) as Record<string, string>[];
      return {
        name: subject.fullName || "",
        category: subject.category || "",
        source: subject.source || "",
        offenses: (Array.isArray(offenseArr) ? offenseArr : [offenseArr]).map(o => ({
          description: o.description || "",
          disposition: o.disposition || undefined,
          date: o.convictionDate || o.offenseDate || undefined,
        })),
      };
    }),
    pulledAt: new Date().toISOString(),
  };
}

// ─── Eviction Extractor ──────────────────────────────────────────────────────

export function extractEviction(response: Record<string, unknown>): EvictionExtract {
  const data = response.data as Record<string, unknown> || {};
  const resp = data.response as Record<string, unknown> || {};
  const candidateArr = (resp.candidate || []) as Record<string, unknown>[];

  return {
    hitCount: Number(resp.count) || candidateArr.length,
    records: candidateArr.map(c => {
      const activity = c.activity as Record<string, string> || {};
      return {
        name: `${c.firstName || ""} ${c.lastName || ""}`.trim(),
        address: `${c.address || ""}, ${c.city || ""}, ${c.state || ""} ${c.zipCode || ""}`.trim(),
        court: activity.court || "",
        filingDate: activity.filingDate || "",
        noticeType: activity.noticeType || "",
        judgmentAmount: activity.judgementAmount || undefined,
        judgmentFor: activity.judgementFor || undefined,
      };
    }),
    pulledAt: new Date().toISOString(),
  };
}

// ─── OFAC Extractor ──────────────────────────────────────────────────────────

export function extractOFAC(response: Record<string, unknown>): OFACExtract {
  const data = response.data as Record<string, unknown> || {};
  const resp = data.response as Record<string, unknown> || {};
  const records = (resp.records as Record<string, unknown>)?.record as Record<string, unknown>[] || [];

  return {
    matchCount: Number(resp.recordCount) || records.length,
    matches: records.map(r => ({
      partyName: (r.partyName as string) || "",
      dataSource: (r.dataSource as string) || "",
      matchScore: Number(r.maxMatchScore) || 0,
      remarks: ((r.remarks as Record<string, unknown>)?.remark as string[]) || [],
    })),
    clear: (Number(resp.recordCount) || records.length) === 0,
    pulledAt: new Date().toISOString(),
  };
}

// ─── Global Watchlist Extractor ──────────────────────────────────────────────

export function extractWatchlist(response: Record<string, unknown>): WatchlistExtract {
  const data = response.data as Record<string, unknown> || {};
  const resp = data.response as Record<string, unknown> || {};
  const records = (resp.records as Record<string, unknown>)?.record as Record<string, unknown>[] || [];

  return {
    matchCount: Number(resp.recordCount) || records.length,
    matches: records.map(r => ({
      partyName: (r.partyName as string) || "",
      dataSource: (r.dataSource as string) || "",
      matchScore: Number(r.maxMatchScore) || 0,
    })),
    clear: (Number(resp.recordCount) || records.length) === 0,
    pulledAt: new Date().toISOString(),
  };
}

// ─── Bankruptcy Extractor ────────────────────────────────────────────────────

export function extractBankruptcy(response: Record<string, unknown>): BankruptcyExtract {
  const data = response.data as Record<string, unknown> || {};
  const resp = data.response as Record<string, unknown> || {};
  const records = (resp.records as Record<string, unknown>)?.record as Record<string, unknown>[] || [];

  return {
    recordCount: Number(resp.recordCount) || records.length,
    records: records.map(r => {
      const bk = r.bankruptcy as Record<string, unknown> || r;
      const filingDate = bk.filingDate as Record<string, number> || {};
      const debtors = bk.debtors as Record<string, unknown> || {};
      const debtorArr = (debtors.debtor || []) as Record<string, unknown>[];
      const matchedParty = bk.matchedParty as Record<string, unknown> || {};
      const parsedParty = matchedParty.parsedParty as Record<string, string> || {};

      let debtorName = parsedParty.companyName || parsedParty.originalName || "";
      if (!debtorName && debtorArr.length > 0) {
        const names = (debtorArr[0].names as Record<string, unknown>)?.name as Record<string, string>[] || [];
        if (names.length > 0) debtorName = names[0].full || names[0].last || "";
      }

      return {
        chapter: String(bk.chapter || ""),
        caseNumber: String(bk.caseNumber || ""),
        courtName: String(bk.courtName || ""),
        filingDate: filingDate.year ? `${filingDate.month}/${filingDate.day}/${filingDate.year}` : "",
        filingStatus: String(bk.filingStatus || ""),
        filerType: String(bk.filerType || ""),
        debtorName,
      };
    }),
    pulledAt: new Date().toISOString(),
  };
}

// ─── Lien & Judgment Extractor ───────────────────────────────────────────────

export function extractLienJudgment(response: Record<string, unknown>): LienJudgmentExtract {
  const data = response.data as Record<string, unknown> || {};
  const resp = data.response as Record<string, unknown> || {};
  const records = (resp.records as Record<string, unknown>)?.record as Record<string, unknown>[] || [];

  let totalAmount = 0;
  const extracted = records.map(r => {
    const amount = r.amount as string || "0";
    const numAmount = parseInt(amount.replace(/\D/g, ""), 10) || 0;
    totalAmount += numAmount;
    const filingDate = r.originFilingDate as Record<string, number> || {};
    const creditors = (r.creditors as Record<string, unknown>)?.creditor as Record<string, unknown>[] || [];
    const creditorName = creditors.length > 0 ? (creditors[0].name as string) || "" : "";

    return {
      type: (r.originFilingType as string) || "",
      amount,
      caseNumber: (r.caseNumber as string) || "",
      filingDate: filingDate.year ? `${filingDate.month}/${filingDate.day}/${filingDate.year}` : "",
      filingState: (r.filingState as string) || "",
      creditor: creditorName,
      status: (r.filingStatus as string) || undefined,
    };
  });

  return {
    recordCount: Number(resp.recordCount) || records.length,
    totalAmount,
    records: extracted,
    pulledAt: new Date().toISOString(),
  };
}

// ─── PitchPoint Extractor (BLJ, Foreclosure, Property) ──────────────────────

export function extractPitchPoint(response: Record<string, unknown>, product: "blj" | "foreclosure" | "property"): PitchPointExtract {
  const data = response.data as Record<string, unknown> || {};
  const status = data.status as Record<string, string> || {};
  const messagesObj = data.messages as Record<string, unknown> || {};
  const messageArr = (messagesObj.message || []) as Record<string, string>[];
  const attachments = data.attachments as Record<string, unknown> || {};
  const attachmentArr = (attachments.attachment || []) as Record<string, unknown>[];
  const hasPdf = attachmentArr.some(a => (a.contentType as string) === "application/pdf");

  return {
    product,
    status: status.code || "",
    statusDescription: status.description || "",
    hasPdf,
    transactionId: (data.transactionID as string) || "",
    messageCount: (Array.isArray(messageArr) ? messageArr : [messageArr]).length,
    messages: (Array.isArray(messageArr) ? messageArr : [messageArr]).map(m => ({
      code: m.code || "",
      description: m.description || "",
    })),
    pulledAt: new Date().toISOString(),
  };
}

// ─── Master Extractor ────────────────────────────────────────────────────────

export function extractReportData(reportType: string, response: Record<string, unknown>): ExtractedMetadata {
  switch (reportType) {
    case "equifax_credit":
      return { type: "equifax_credit", extract: extractEquifax(response) };
    case "experian_credit":
      return { type: "experian_credit", extract: extractExperian(response) };
    case "transunion_credit":
      return { type: "transunion_credit", extract: extractTransUnion(response) };
    case "criminal":
      return { type: "criminal", extract: extractCriminal(response) };
    case "eviction":
      return { type: "eviction", extract: extractEviction(response) };
    case "ofac":
      return { type: "ofac", extract: extractOFAC(response) };
    case "global_watchlist":
      return { type: "global_watchlist", extract: extractWatchlist(response) };
    case "bankruptcy":
      return { type: "bankruptcy", extract: extractBankruptcy(response) };
    case "lien_judgment":
      return { type: "lien_judgment", extract: extractLienJudgment(response) };
    case "pitchpoint_blj":
      return { type: "pitchpoint_blj", extract: extractPitchPoint(response, "blj") };
    case "pitchpoint_foreclosure":
      return { type: "pitchpoint_foreclosure", extract: extractPitchPoint(response, "foreclosure") };
    case "pitchpoint_property":
      return { type: "pitchpoint_property", extract: extractPitchPoint(response, "property") };
    default:
      return { type: reportType, extract: { success: response.success, pulledAt: new Date().toISOString() } };
  }
}

// ─── Credit Score Helpers ────────────────────────────────────────────────────

/** Calculate the middle score (used by investors) from up to 3 bureau scores */
export function getMiddleScore(scores: (number | null | undefined)[]): number | null {
  const valid = scores.filter((s): s is number => s != null && s > 0).sort((a, b) => a - b);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];
  if (valid.length === 2) return Math.min(...valid); // conservative: use lower of 2
  return valid[1]; // middle of 3
}

/** Build the creditScores object for the deals table from individual bureau reports */
export function buildCreditScores(
  equifax: number | null | undefined,
  experian: number | null | undefined,
  transunion: number | null | undefined,
): Record<string, unknown> {
  return {
    equifax: equifax || null,
    experian: experian || null,
    transunion: transunion || null,
    middle: getMiddleScore([equifax, experian, transunion]),
    pulledAt: new Date().toISOString(),
  };
}
