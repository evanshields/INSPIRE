import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const rows = await db
      .select({
        id: documents.id,
        originalFilename: documents.originalFilename,
        category: documents.category,
        documentType: documents.documentType,
        status: documents.status,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .where(eq(documents.dealId, id))
      .orderBy(desc(documents.createdAt));

    return NextResponse.json({ documents: rows });
  } catch (error) {
    console.error("Error listing documents:", error);
    return NextResponse.json({ documents: [] });
  }
}
