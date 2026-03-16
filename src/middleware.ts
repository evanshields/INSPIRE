import { NextRequest, NextResponse } from "next/server";

// --- Borrower-facing routes (borrow.usdvcapital.com) ---
const BORROW_PATHS = [
  "/",
  "/apply",
  "/prequal",
  "/application",
  "/schedule-call",
  "/my-applications",
];

const BORROW_API_PREFIXES = [
  "/api/quick-apply",
  "/api/preapproval",
  "/api/full-application",
  "/api/my-applications",
  "/api/borrower",
];

// --- Operations routes (inspire.usdvcapital.com) ---
const OPERATIONS_PATHS = [
  "/dashboard",
  "/loans",
  "/partners",
  "/investors",
  "/agents",
  "/pipeline",
  "/tasks",
  "/settings",
  "/login",
];

const OPERATIONS_API_PREFIXES = ["/api/admin", "/api/v1", "/api/cron", "/api/upload"];

// --- Always allowed (static assets, etc.) ---
const ALWAYS_ALLOW_PREFIXES = ["/_next", "/assets", "/favicon.ico"];

function getHostname(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const host = forwarded || request.headers.get("host") || "localhost";
  return host.split(":")[0].toLowerCase();
}

type Platform = "borrow" | "operations" | "partner" | "upload" | "dev";

function getPlatform(hostname: string): Platform {
  if (hostname === "borrow.usdvcapital.com") return "borrow";
  if (hostname === "inspire.usdvcapital.com") return "operations";
  if (hostname === "partner.usdvcapital.com") return "partner";
  if (hostname === "upload.usdvcapital.com") return "upload";
  return "dev"; // localhost, IP addresses, preview deployments
}

function pathStartsWith(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p + "?")
  );
}

function pathExactOrSub(pathname: string, paths: string[]): boolean {
  return paths.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = getHostname(request);
  const platform = getPlatform(hostname);

  // Always allow static assets
  if (pathStartsWith(pathname, ALWAYS_ALLOW_PREFIXES)) {
    return NextResponse.next();
  }

  // /admin → /loans redirect (all platforms)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/loans";
    return NextResponse.redirect(url, 308);
  }

  // /borrowers → /loans redirect (old URL)
  if (pathname === "/borrowers" || pathname.startsWith("/borrowers/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/borrowers/, "/loans");
    return NextResponse.redirect(url, 308);
  }

  // Dev mode: allow everything
  if (platform === "dev") {
    return NextResponse.next();
  }

  // Upload portal: public document upload
  if (platform === "upload") {
    if (pathname.startsWith("/api/upload/")) {
      return NextResponse.next();
    }
    if (pathname.startsWith("/upload/")) {
      return NextResponse.next();
    }
    // Rewrite /<token> → /upload/<token> so upload.usdvcapital.com/<token> works
    if (pathname !== "/" && !pathname.startsWith("/_next")) {
      const url = request.nextUrl.clone();
      url.pathname = "/upload" + pathname;
      return NextResponse.rewrite(url);
    }
    // Root shows a helpful message
    return new NextResponse(
      `<!DOCTYPE html>
      <html><head><title>USDV Capital Upload</title>
      <style>body{font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0a0a0a;color:#e5e7eb}
      .card{text-align:center;padding:3rem;border-radius:1rem;background:#111;border:1px solid #222}
      h1{margin:0 0 0.5rem;font-size:1.5rem;color:white}p{margin:0;color:#9ca3af}</style></head>
      <body><div class="card"><h1>USDV Capital</h1><p>Please use the upload link provided by your loan officer.</p></div></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } }
    );
  }

  // Partner portal: stub
  if (platform === "partner") {
    return new NextResponse(
      `<!DOCTYPE html>
      <html><head><title>USDV Capital Partners</title>
      <style>body{font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f9fafb;color:#111827}
      .card{text-align:center;padding:3rem;border-radius:1rem;background:white;box-shadow:0 1px 3px rgba(0,0,0,0.1)}
      h1{margin:0 0 0.5rem;font-size:1.5rem}p{margin:0;color:#6b7280}</style></head>
      <body><div class="card"><h1>USDV Capital Partner Portal</h1><p>Coming soon.</p></div></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } }
    );
  }

  // Borrow platform: restrict to borrower routes
  if (platform === "borrow") {
    // Allow the prequal thank-you sub-route
    if (pathname.startsWith("/prequal/")) return NextResponse.next();

    if (
      pathExactOrSub(pathname, BORROW_PATHS) ||
      pathStartsWith(pathname, BORROW_API_PREFIXES)
    ) {
      return NextResponse.next();
    }
    // Redirect unauthorized paths to landing page
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Operations platform: restrict to operations routes
  if (platform === "operations") {
    if (
      pathExactOrSub(pathname, OPERATIONS_PATHS) ||
      pathStartsWith(pathname, OPERATIONS_API_PREFIXES)
    ) {
      return NextResponse.next();
    }
    // Redirect unauthorized paths to dashboard
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
