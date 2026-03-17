// ─── CRS Credit API Client ──────────────────────────────────────────────────
// Handles authentication, token caching, and all product integrations.
// Follows the singleton pattern from google-drive.ts.

// ─── Types ──────────────────────────────────────────────────────────────────

export class CRSCreditError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public endpoint: string,
    public responseBody?: unknown
  ) {
    super(message);
    this.name = "CRSCreditError";
  }
}

export interface CreditReportParams {
  firstName: string;
  lastName: string;
  middleName?: string;
  ssn: string; // 9 digits, no dashes
  dob?: string; // YYYY-MM-DD
  street1: string;
  city: string;
  state: string; // 2-char
  zip: string;
}

export interface CreditReportResult {
  requestId: string;
  reportJson: Record<string, unknown>;
  pdfBuffer: Buffer | null;
  scores: {
    equifax?: number;
    experian?: number;
    transunion?: number;
  };
}

export interface CriminalCheckParams {
  firstName: string;
  lastName: string;
  middleName?: string;
  ssn?: string;
  dob?: string; // MM-DD-YYYY for CIC
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
}

export interface CriminalCheckResult {
  status: "pending" | "completed" | "error";
  data?: Record<string, unknown>;
  errorMessage?: string;
}

export interface OfacScreeningParams {
  firstName: string;
  lastName: string;
  middleName?: string;
  dob?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
}

export interface OfacScreeningResult {
  matches: Record<string, unknown>[];
  isClean: boolean;
  rawResponse: Record<string, unknown>;
}

// ─── Configuration ──────────────────────────────────────────────────────────

function getConfig() {
  return {
    baseUrl: process.env.CRS_CREDIT_BASE_URL || "",
    username: process.env.CRS_CREDIT_USERNAME || "",
    password: process.env.CRS_CREDIT_PASSWORD || "",
    creditConfig: process.env.CRS_CREDIT_CONFIG || "",
    criminalConfig: process.env.CRS_CREDIT_CRIMINAL_CONFIG || "",
    xgsConfig: process.env.CRS_CREDIT_XGS_CONFIG || "",
  };
}

export function isConfigured(): boolean {
  const config = getConfig();
  return !!(config.baseUrl && config.username && config.password);
}

// ─── Auth / Token Management ────────────────────────────────────────────────

let cachedToken: string | null = null;
let tokenExpiresAt: number = 0;
let cachedRefreshToken: string | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  if (cachedRefreshToken) {
    try {
      return await refreshToken();
    } catch {
      // Fall through to full login
    }
  }

  return await login();
}

async function login(): Promise<string> {
  const config = getConfig();
  const res = await fetch(`${config.baseUrl}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: config.username,
      password: config.password,
    }),
  });

  if (!res.ok) {
    throw new CRSCreditError(
      `Login failed: ${res.statusText}`,
      res.status,
      "/users/login"
    );
  }

  const data = await res.json();
  cachedToken = data.token;
  cachedRefreshToken = data.refreshToken;
  tokenExpiresAt = Date.now() + (data.expires ?? 3600) * 1000;
  return cachedToken!;
}

async function refreshToken(): Promise<string> {
  const config = getConfig();
  const res = await fetch(`${config.baseUrl}/users/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: cachedRefreshToken }),
  });

  if (!res.ok) {
    cachedRefreshToken = null;
    throw new CRSCreditError(
      "Token refresh failed",
      res.status,
      "/users/refresh-token"
    );
  }

  const data = await res.json();
  cachedToken = data.token;
  cachedRefreshToken = data.refreshToken;
  tokenExpiresAt = Date.now() + (data.expires ?? 3600) * 1000;
  return cachedToken!;
}

async function apiRequest(
  method: string,
  path: string,
  body?: unknown
): Promise<{ data: Record<string, unknown>; headers: Headers }> {
  const config = getConfig();
  const token = await getToken();

  const res = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let errorBody: unknown;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = await res.text();
    }
    throw new CRSCreditError(
      `CRS API error: ${res.status} ${res.statusText}`,
      res.status,
      path,
      errorBody
    );
  }

  const data = await res.json();
  return { data, headers: res.headers };
}

async function apiRequestPdf(
  method: string,
  path: string,
  body?: unknown
): Promise<Buffer> {
  const config = getConfig();
  const token = await getToken();

  const res = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    throw new CRSCreditError(
      `CRS PDF request failed: ${res.status}`,
      res.status,
      path
    );
  }

  return Buffer.from(await res.arrayBuffer());
}

// ─── Credit Report (Tri-Merge) ──────────────────────────────────────────────

export async function orderCreditReport(
  params: CreditReportParams
): Promise<CreditReportResult> {
  if (!isConfigured()) {
    throw new CRSCreditError(
      "CRS Credit not configured",
      400,
      "/credit-report"
    );
  }

  const config = getConfig();

  // Step 1: Request JSON credit report from each bureau
  // The tri-merge config typically hits all 3 bureaus in one call
  const requestBody = {
    firstName: params.firstName,
    lastName: params.lastName,
    middleName: params.middleName || undefined,
    ssn: params.ssn,
    dob: params.dob || undefined,
    street1: params.street1,
    city: params.city,
    state: params.state,
    zip: params.zip,
  };

  // Equifax
  const eqfResult = await apiRequest(
    "POST",
    `/equifax/credit-report/${config.creditConfig}`,
    requestBody
  );
  const eqfRequestId = eqfResult.headers.get("RequestID") || eqfResult.headers.get("requestid") || "";

  // Experian
  const expResult = await apiRequest(
    "POST",
    `/experian/credit-profile/credit-report/basic/${config.creditConfig}`,
    requestBody
  );
  const expRequestId = expResult.headers.get("RequestID") || expResult.headers.get("requestid") || "";

  // TransUnion
  const tuResult = await apiRequest(
    "POST",
    `/transunion/credit-report/basic/${config.creditConfig}`,
    requestBody
  );
  const tuRequestId = tuResult.headers.get("RequestID") || tuResult.headers.get("requestid") || "";

  // Extract scores from responses
  const scores: CreditReportResult["scores"] = {};
  try {
    scores.equifax = extractScore(eqfResult.data, "equifax");
    scores.experian = extractScore(expResult.data, "experian");
    scores.transunion = extractScore(tuResult.data, "transunion");
  } catch {
    // Scores may not be available in all responses
  }

  // Step 2: Request PDF (use Equifax as primary report)
  let pdfBuffer: Buffer | null = null;
  if (eqfRequestId) {
    try {
      pdfBuffer = await apiRequestPdf(
        "POST",
        `/equifax/custom-credit-report/${eqfRequestId}/${config.creditConfig}`,
        requestBody
      );
    } catch {
      // PDF generation is optional — don't fail the whole request
    }
  }

  return {
    requestId: eqfRequestId || expRequestId || tuRequestId,
    reportJson: {
      equifax: eqfResult.data,
      experian: expResult.data,
      transunion: tuResult.data,
    },
    pdfBuffer,
    scores,
  };
}

function extractScore(data: Record<string, unknown>, bureau: string): number | undefined {
  // CRS response structure varies — attempt common paths
  if (bureau === "equifax") {
    const d = data as Record<string, unknown>;
    const models = (d.models || d.scoreModels || d.data) as Record<string, unknown> | undefined;
    if (models && typeof models === "object") {
      const score = (models as Record<string, unknown>).score ?? (models as Record<string, unknown>).creditScore;
      if (typeof score === "number") return score;
    }
  }
  // Generic fallback: search for common score field names
  const json = JSON.stringify(data);
  const match = json.match(/"(?:score|creditScore|riskScore)"\s*:\s*(\d{3})/);
  if (match) return parseInt(match[1], 10);
  return undefined;
}

// ─── Criminal Background Check (CIC) ───────────────────────────────────────

export async function orderCriminalCheck(
  params: CriminalCheckParams
): Promise<{ requestId: string }> {
  if (!isConfigured()) {
    throw new CRSCreditError(
      "CRS Credit not configured",
      400,
      "/criminal/new-request"
    );
  }

  const config = getConfig();

  // CIC uses MM-DD-YYYY date format
  let cicDob: string | undefined;
  if (params.dob) {
    const parts = params.dob.split("-");
    if (parts.length === 3 && parts[0].length === 4) {
      cicDob = `${parts[1]}-${parts[2]}-${parts[0]}`; // YYYY-MM-DD → MM-DD-YYYY
    } else {
      cicDob = params.dob;
    }
  }

  const requestBody = {
    reference: `USDV-${Date.now()}`,
    subjectInfo: {
      last: params.lastName,
      first: params.firstName,
      middle: params.middleName || undefined,
      dob: cicDob,
      ssn: params.ssn || undefined,
      houseNumber: params.street?.match(/^\d+/)?.[0] || undefined,
      streetName: params.street?.replace(/^\d+\s*/, "") || undefined,
      city: params.city || undefined,
      state: params.state || undefined,
      zip: params.zip || undefined,
    },
    coverageCheckDisabled: false,
  };

  const { data } = await apiRequest(
    "POST",
    `/criminal/new-request`,
    requestBody
  );

  const responseId =
    (data as Record<string, unknown>).responseID ||
    (data as Record<string, unknown>).requestId ||
    (data as Record<string, unknown>).id ||
    "";

  return { requestId: String(responseId) };
}

export async function getCriminalCheckResult(
  requestId: string
): Promise<CriminalCheckResult> {
  if (!isConfigured()) {
    throw new CRSCreditError(
      "CRS Credit not configured",
      400,
      "/criminal/get-response"
    );
  }

  try {
    const { data } = await apiRequest(
      "GET",
      `/criminal/get-response/${requestId}`
    );

    const orderResponse = (data as Record<string, unknown>).orderResponse as
      | Record<string, unknown>
      | undefined;
    const hasResults =
      !!(data as Record<string, unknown>).cicCriminal ||
      (orderResponse?.message as string)?.toLowerCase().includes("complete");

    if (hasResults) {
      return { status: "completed", data };
    }

    return { status: "pending" };
  } catch (err) {
    if (err instanceof CRSCreditError && err.statusCode === 404) {
      return { status: "pending" };
    }
    return {
      status: "error",
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// ─── OFAC / Sanctions Screening ─────────────────────────────────────────────

export async function orderOfacScreening(
  params: OfacScreeningParams
): Promise<OfacScreeningResult> {
  if (!isConfigured()) {
    throw new CRSCreditError(
      "CRS Credit not configured",
      400,
      "/xgs/search"
    );
  }

  const config = getConfig();

  const requestBody = {
    glbPurpose: null,
    dlPurpose: 0,
    searchType: "NMS_PEP_OFAC_SANC",
    input: {
      blockID: `USDV-${Date.now()}`,
      records: [
        {
          entity: {},
          name: {
            first: params.firstName,
            middle: params.middleName || undefined,
            last: params.lastName,
          },
          address: params.address
            ? {
                street: params.address.street || undefined,
                city: params.address.city || undefined,
                state: params.address.state || undefined,
                zip: params.address.zip || undefined,
              }
            : undefined,
          dob: params.dob || undefined,
        },
      ],
    },
  };

  const { data } = await apiRequest(
    "POST",
    `/xgs/search/${config.xgsConfig}`,
    requestBody
  );

  // Parse results for matches
  const records = (data as Record<string, unknown>).records as Record<string, unknown>[] | undefined;
  const resultRecords = records?.[0] as Record<string, unknown> | undefined;
  const matches = ((resultRecords?.resultRecord || []) as Record<string, unknown>[]).filter(
    (r) => {
      const flags = r.redFlags as unknown[] | undefined;
      return flags && flags.length > 0;
    }
  );

  return {
    matches,
    isClean: matches.length === 0,
    rawResponse: data,
  };
}
