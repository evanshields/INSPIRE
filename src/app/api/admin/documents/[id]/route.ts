import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";
import { deleteFileFromDrive } from "@/lib/google-drive";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id));

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // If request accepts HTML (browser click), redirect to Google Drive
    const accept = request.headers.get("accept") || "";
    if (doc.fileUrl && accept.includes("text/html")) {
      return NextResponse.redirect(doc.fileUrl);
    }

    return NextResponse.json({ success: true, document: doc });
  } catch (error) {
    console.error("Error fetching document:", error);
    return NextResponse.json(
      { error: "Failed to fetch document" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { category, documentType, status, rejectionReason, rejectionNotes } =
      body;

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (category !== undefined) updates.category = category;
    if (documentType !== undefined) updates.documentType = documentType;
    if (status !== undefined) updates.status = status;
    if (rejectionReason !== undefined) updates.rejectionReason = rejectionReason;
    if (rejectionNotes !== undefined) updates.rejectionNotes = rejectionNotes;

    const [updated] = await db
      .update(documents)
      .set(updates)
      .where(eq(documents.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, document: updated });
  } catch (error) {
    console.error("Error updating document:", error);
    return NextResponse.json(
      { error: "Failed to update document" },
      { status: 500 }
    );
  }
}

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
    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id));

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (doc.driveFileId) {
      await deleteFileFromDrive(doc.driveFileId);
    }

    await db.delete(documents).where(eq(documents.id, id));

    await logActivity({
      applicationId: doc.dealId,
      activityType: "document_deleted",
      description: "Document deleted: " + (doc.originalFilename || doc.filename),
      previousValue: {
        filename: doc.filename,
        category: doc.category,
        documentType: doc.documentType,
      },
      performedBy: user.email,
      performedByName:
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.email,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting document:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
