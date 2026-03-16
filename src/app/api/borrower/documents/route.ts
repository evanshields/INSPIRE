import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { documents, borrowerSessions } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";

async function getBorrowerFromSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("borrower_session")?.value;
  if (!token) return null;

  const [session] = await db
    .select()
    .from(borrowerSessions)
    .where(
      eq(borrowerSessions.token, token)
    );

  if (!session) return null;
  if (session.expiresAt && new Date(session.expiresAt) < new Date())
    return null;
  if (session.isUsed === false) return null; // not yet verified

  return session;
}

export async function GET(request: NextRequest) {
  const session = await getBorrowerFromSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dealId = request.nextUrl.searchParams.get("dealId");
  if (!dealId) {
    return NextResponse.json(
      { error: "dealId is required" },
      { status: 400 }
    );
  }

  try {
    const rows = await db
      .select()
      .from(documents)
      .where(eq(documents.dealId, dealId))
      .orderBy(desc(documents.createdAt));

    return NextResponse.json({ success: true, documents: rows });
  } catch (error) {
    console.error("Error listing borrower documents:", error);
    return NextResponse.json(
      { error: "Failed to list documents" },
      { status: 500 }
    );
  }
}
