import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { uploadTokens } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const [updated] = await db
      .update(uploadTokens)
      .set({ isActive: false })
      .where(eq(uploadTokens.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Token not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deactivating upload token:", error);
    return NextResponse.json(
      { error: "Failed to deactivate upload token" },
      { status: 500 }
    );
  }
}
