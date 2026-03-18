import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { vendorReports, deals, documents } from "@/lib/db/schema";
import { eq, or, desc } from "drizzle-orm";

/** Resolve an application ID to a deal ID if needed */
async function resolveDealId(id: string): Promise<string> {
  if (id.startsWith("DEAL-")) return id;

  const [deal] = await db
    .select({ id: deals.id })
    .from(deals)
    .where(
      or(
        eq(deals.quickAppId, id),
        eq(deals.prequalId, id),
        eq(deals.fullAppId, id),
      )
    );

  return deal?.id || id;
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawId = request.nextUrl.searchParams.get("dealId");
  if (!rawId) {
    return NextResponse.json({ error: "dealId is required" }, { status: 400 });
  }

  const dealId = await resolveDealId(rawId);

  const rows = await db
    .select({
      report: vendorReports,
      docUrl: documents.fileUrl,
      docMimeType: documents.mimeType,
    })
    .from(vendorReports)
    .leftJoin(documents, eq(vendorReports.pdfDocumentId, documents.id))
    .where(eq(vendorReports.dealId, dealId))
    .orderBy(desc(vendorReports.createdAt));

  const reports = rows.map((r) => ({
    ...r.report,
    driveUrl: r.docUrl || null,
    docMimeType: r.docMimeType || null,
  }));

  return NextResponse.json({ reports });
}
