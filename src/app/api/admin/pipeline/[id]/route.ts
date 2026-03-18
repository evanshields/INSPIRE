import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { deals } from "@/lib/db/schema";
import { eq, or } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Look up by deal ID or by linked application ID
  let [deal] = await db.select().from(deals).where(eq(deals.id, id));
  if (!deal) {
    [deal] = await db.select().from(deals).where(
      or(
        eq(deals.quickAppId, id),
        eq(deals.prequalId, id),
        eq(deals.fullAppId, id),
      )
    );
  }

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  return NextResponse.json({ deal });
}
