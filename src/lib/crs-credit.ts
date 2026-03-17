// ─── CRS Credit API Client ────────────────────────────────────────────────────
// Handles authentication (JWT token caching), and provides methods for all
// activated CRS products: credit reports, criminal/eviction, OFAC, watchlist,
// lien/judgment, bankruptcy, PitchPoint BLJ/foreclosure/property, motor vehicle.
// API docs: https://crscreditapi.redoc.ly/
// Sandbox host: api-sandbox.stitchcredit.com

const CRS_HOST = process.env.CRS_API_HOST || "api-sandbox.stitchcredit.com";
const CRS_USERNAME = process.env.CRS_API_USERNAME || "";
const CRS_PASSWORD = process.env.CRS_API_PASSWORD || "";

const CRS_BASE_PATH = process.env.CRS_API_BASE_PATH || "/api";
const BASE_URL = `https://${CRS_HOST}${CRS_BASE_PATH}`;

// ─── Token Cache ─────────────────────────────────────────────────────────────

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getToken(): Promise<string> {
  // Reuse if valid (with 60s buffer)
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const res = await fetch(`${BASE_URL}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ username: CRS_USERNAME, password: CRS_PASSWORD }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`CRS login failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  cachedToken = data.token || data.accessToken;
  if (!cachedToken) throw new Error("CRS login: no token in response");

  // Default 1-hour expiry if not specified
  const expiresIn = data.expiresIn || 3600;
  tokenExpiresAt = Date.now() + expiresIn * 1000;

  return cachedToken;
}

async function crsRequest(
  path: string,
  options: { method?: string; body?: unknown; accept?: string } = {}
): Promise<Response> {
  const token = await getToken();
  const { method = "POST", body, accept = "application/json" } = options;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: accept,
      Authorization: `Bearer ${token}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  // If 401, clear cache and retry once
  if (res.status === 401) {
    cachedToken = null;
    const freshToken = await getToken();
    return fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: accept,
        Authorization: `Bearer ${freshToken}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }

  return res;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface CRSBorrowerInfo {
  firstName: string;
  middleName?: string;
  lastName: string;
  ssn: string; // 9 digits, no dashes
  dob: string; // YYYY-MM-DD
  street1: string;
  street2?: string;
  city: string;
  state: string; // 2-letter
  zip: string;
}

export interface CRSCreditResult {
  success: boolean;
  requestId?: string;
  bureau: string;
  data?: unknown;
  error?: string;
}

export interface CRSReportResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

// ─── Credit Reports (Prequal - Soft Pull, FICO 9) ───────────────────────────

export async function pullEquifaxCredit(borrower: CRSBorrowerInfo): Promise<CRSCreditResult> {
  try {
    const res = await crsRequest("/equifax/credit-report/efx-prequal-fico9", {
      body: {
        firstName: borrower.firstName,
        middleName: borrower.middleName || "",
        lastName: borrower.lastName,
        ssn: borrower.ssn,
        dob: borrower.dob,
        houseNumber: extractHouseNumber(borrower.street1),
        streetName: extractStreetName(borrower.street1),
        city: borrower.city,
        state: borrower.state,
        zip: borrower.zip,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, bureau: "Equifax", error: `HTTP ${res.status}: ${text}` };
    }

    const data = await res.json();
    return {
      success: true,
      bureau: "Equifax",
      requestId: data.requestId || data.RequestID,
      data,
    };
  } catch (err) {
    return { success: false, bureau: "Equifax", error: String(err) };
  }
}

export async function pullExperianCredit(borrower: CRSBorrowerInfo): Promise<CRSCreditResult> {
  try {
    const res = await crsRequest("/experian/credit-profile/credit-report/basic/exp-prequal-fico9", {
      body: {
        firstName: borrower.firstName,
        lastName: borrower.lastName,
        street1: borrower.street1,
        street2: borrower.street2 || "",
        city: borrower.city,
        state: borrower.state,
        zip: borrower.zip,
        ssn: borrower.ssn,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, bureau: "Experian", error: `HTTP ${res.status}: ${text}` };
    }

    const data = await res.json();
    return {
      success: true,
      bureau: "Experian",
      requestId: data.requestId || data.RequestID,
      data,
    };
  } catch (err) {
    return { success: false, bureau: "Experian", error: String(err) };
  }
}

export async function pullTransUnionCredit(borrower: CRSBorrowerInfo): Promise<CRSCreditResult> {
  try {
    const res = await crsRequest("/transunion/credit-report/basic/tu-prequal-fico9", {
      body: {
        firstName: borrower.firstName,
        middleName: borrower.middleName || "",
        lastName: borrower.lastName,
        street1: borrower.street1,
        city: borrower.city,
        state: borrower.state,
        zip: borrower.zip,
        ssn: borrower.ssn,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, bureau: "TransUnion", error: `HTTP ${res.status}: ${text}` };
    }

    const data = await res.json();
    return {
      success: true,
      bureau: "TransUnion",
      requestId: data.requestId || data.RequestID,
      data,
    };
  } catch (err) {
    return { success: false, bureau: "TransUnion", error: String(err) };
  }
}

/** Pull all 3 bureaus in parallel (tri-merge prequal) */
export async function pullTriMergeCredit(borrower: CRSBorrowerInfo) {
  const [equifax, experian, transunion] = await Promise.all([
    pullEquifaxCredit(borrower),
    pullExperianCredit(borrower),
    pullTransUnionCredit(borrower),
  ]);
  return { equifax, experian, transunion };
}

/** Get PDF for a credit report by requestId */
export async function getCreditReportPDF(
  bureau: "equifax" | "experian" | "transunion",
  requestId: string
): Promise<{ success: boolean; pdf?: ArrayBuffer; error?: string }> {
  const paths: Record<string, string> = {
    equifax: `/equifax/custom-credit-report/${requestId}/efx-prequal-fico9`,
    experian: `/experian/credit-profile/custom-credit-report/pdf/${requestId}/exp-prequal-fico9`,
    transunion: `/transunion/custom-credit-report/pdf/${requestId}/tu-prequal-fico9`,
  };

  try {
    const res = await crsRequest(paths[bureau], { accept: "application/pdf" });
    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }
    const pdf = await res.arrayBuffer();
    return { success: true, pdf };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Criminal Report (CIC) ──────────────────────────────────────────────────

export async function pullCriminalReport(borrower: CRSBorrowerInfo): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/criminal/new-request", {
      body: {
        subjectInfo: {
          first: borrower.firstName,
          middle: borrower.middleName || "",
          last: borrower.lastName,
          dob: formatDobMMDDYYYY(borrower.dob),
          ssn: formatSSNDashed(borrower.ssn),
          houseNumber: extractHouseNumber(borrower.street1),
          streetName: extractStreetName(borrower.street1),
          city: borrower.city,
          state: borrower.state,
          zip: borrower.zip,
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Eviction Report (CIC) ──────────────────────────────────────────────────

export async function pullEvictionReport(borrower: CRSBorrowerInfo): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/eviction/new-request", {
      body: {
        subjectInfo: {
          first: borrower.firstName,
          middle: borrower.middleName || "",
          last: borrower.lastName,
          dob: formatDobMMDDYYYY(borrower.dob),
          ssn: formatSSNDashed(borrower.ssn),
          houseNumber: extractHouseNumber(borrower.street1),
          streetName: extractStreetName(borrower.street1),
          city: borrower.city,
          state: borrower.state,
          zip: borrower.zip,
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── OFAC / Global Watchlist (LexisNexis) ────────────────────────────────────

export async function pullOFACSearch(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "dob">
): Promise<CRSReportResult> {
  try {
    const fullName = `${borrower.firstName} ${borrower.lastName}`;
    const res = await crsRequest("/gwls/ofac", {
      body: {
        queryId: `ofac-${Date.now()}`,
        threshold: 0.7,
        returnCount: 10,
        startingRecord: 1,
        name: { full: fullName },
        dob: borrower.dob,
        birthYearRadius: 2,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Lien & Judgment Search (LexisNexis) ─────────────────────────────────────

export async function pullLienJudgmentSearch(borrower: CRSBorrowerInfo): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/ljs", {
      body: {
        user: { dlpurpose: "0", glbpurpose: "0" },
        searchBy: {
          name: {
            searchIndicator: 0,
            person: {
              unparsed: `${borrower.lastName} ${borrower.firstName}`,
            },
            source: "INPUT",
          },
          address: {
            line1: borrower.street1,
            city: borrower.city,
            state: borrower.state,
            zipCode: borrower.zip,
          },
          ssn: borrower.ssn,
          includeLiens: true,
          includeJudgments: true,
          includeEvictions: false,
        },
        options: {
          returnCount: 25,
          startingRecord: 1,
          includeAlsoFound: true,
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Global Watchlist Search — Full (LexisNexis) ─────────────────────────────

export async function pullGlobalWatchlistSearch(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "dob">
): Promise<CRSReportResult> {
  try {
    const fullName = `${borrower.firstName} ${borrower.lastName}`;
    const res = await crsRequest("/gwls", {
      body: {
        glbPurpose: "6",
        dlpurpose: "3",
        watchListStr: "ALL",
        searchType: "B",
        queryId: `gwls-${Date.now()}`,
        threshold: 0.7,
        returnCount: 10,
        startingRecord: 1,
        name: { full: fullName },
        dob: borrower.dob,
        birthYearRadius: 2,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Lien & Judgment Report (LexisNexis) ────────────────────────────────────

export async function pullLienJudgmentReport(
  uniqueId: string
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/ljr", {
      body: { reportBy: { uniqueId } },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Bankruptcy Search (LexisNexis) ─────────────────────────────────────────

export async function pullBankruptcySearch(borrower: CRSBorrowerInfo): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/bankruptcys", {
      body: {
        user: { dlpurpose: "0", glbpurpose: "0" },
        searchBy: {
          name: {
            person: {
              unparsed: `${borrower.firstName} ${borrower.lastName}`,
            },
            source: "INPUT",
          },
          address: {
            line1: borrower.street1,
            city: borrower.city,
            state: borrower.state,
            zipCode: borrower.zip,
          },
          ssn: borrower.ssn,
        },
        options: {
          returnCount: 10,
          startingRecord: 1,
          includeAlsoFound: true,
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Bankruptcy Report (LexisNexis) ─────────────────────────────────────────

export async function pullBankruptcyReport(
  businessId: string
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/bankruptcyr", {
      body: { reportBy: { businessId } },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── PitchPoint: Bankruptcy, Liens & Judgments (FCRA) ───────────────────────

export async function pullPitchPointBLJ(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "ssn">
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/pp/fcrablj", {
      body: {
        terms: {
          term: [{
            person: {
              firstName: borrower.firstName,
              lastName: borrower.lastName,
              ssn: borrower.ssn,
            },
          }],
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

/** PitchPoint BLJ — PDF variant (returns base64 PDF in response) */
export async function pullPitchPointBLJPdf(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "ssn">
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/pp/fcrablj/pdf", {
      body: {
        terms: {
          term: [{
            person: {
              firstName: borrower.firstName,
              lastName: borrower.lastName,
              ssn: borrower.ssn,
            },
          }],
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── PitchPoint: Foreclosure Search ─────────────────────────────────────────

export async function pullPitchPointForeclosure(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "ssn" | "dob">
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/pp/foreclosure", {
      body: {
        terms: {
          term: [{
            person: {
              firstName: borrower.firstName,
              lastName: borrower.lastName,
              ssn: borrower.ssn,
              dob: formatDobMMDDYYYY(borrower.dob),
            },
          }],
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── PitchPoint: Property Report ────────────────────────────────────────────

export interface CRSPropertyAddress {
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
}

export async function pullPitchPointProperty(
  address: CRSPropertyAddress
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/pp/property", {
      body: {
        terms: {
          term: [{
            property: { address },
          }],
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Motor Vehicle Search (LexisNexis) ──────────────────────────────────────

export async function pullMotorVehicleSearch(
  borrower: Pick<CRSBorrowerInfo, "firstName" | "lastName" | "ssn">
): Promise<CRSReportResult> {
  try {
    const fullName = `${borrower.firstName} ${borrower.lastName}`;
    const res = await crsRequest("/mvs", {
      body: {
        searchBy: {
          name: { full: fullName },
          ssn: borrower.ssn,
        },
        options: {
          returnCount: 50,
          startingRecord: 1,
          usePhonetics: true,
          useNicknames: true,
          includeAlsoFound: true,
          dataSource: "LOCAL",
          realTimePermissibleUse: "VerifyFraudOrDebt",
          includeNonRegulatedVehicleSources: true,
          multiFamilyDwelling: true,
        },
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── Motor Vehicle Report (LexisNexis) ──────────────────────────────────────

export async function pullMotorVehicleReport(
  vehicleRecordId: string
): Promise<CRSReportResult> {
  try {
    const res = await crsRequest("/mvr", {
      body: { reportBy: { vehicleRecordId } },
    });

    if (!res.ok) {
      const text = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${text}` };
    }

    return { success: true, data: await res.json() };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─── System Health Check ─────────────────────────────────────────────────────

export async function checkCRSHealth(): Promise<{ healthy: boolean; details?: unknown }> {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/system/health`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { healthy: false };
    return { healthy: true, details: await res.json() };
  } catch {
    return { healthy: false };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Extract house number from "123 Main St" → "123" */
function extractHouseNumber(street: string): string {
  const match = street.match(/^(\d+)\s/);
  return match ? match[1] : "";
}

/** Extract street name from "123 Main St" → "Main St" */
function extractStreetName(street: string): string {
  return street.replace(/^\d+\s+/, "");
}

/** Convert YYYY-MM-DD to MM-DD-YYYY for CIC endpoints */
function formatDobMMDDYYYY(dob: string): string {
  const [y, m, d] = dob.split("-");
  return `${m}-${d}-${y}`;
}

/** Convert 9-digit SSN to XXX-XX-XXXX format */
function formatSSNDashed(ssn: string): string {
  const digits = ssn.replace(/\D/g, "");
  if (digits.length !== 9) return ssn;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}
