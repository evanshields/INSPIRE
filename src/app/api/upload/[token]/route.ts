import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { documents, uploadTokens } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { uploadFileToDrive, getTargetFolderId } from "@/lib/google-drive";
import { validateFile, generateFilename } from "@/lib/documents";
import { classifyDocument } from "@/lib/vault-agent";
import { logActivity } from "@/lib/db/audit";

async function getValidToken(tokenValue: string) {
  const [token] = await db
    .select()
    .from(uploadTokens)
    .where(eq(uploadTokens.token, tokenValue));

  if (!token) return null;
  if (!token.isActive) return null;
  if (token.expiresAt && new Date(token.expiresAt) < new Date()) return null;

  return token;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token: tokenValue } = await params;

  try {
    const token = await getValidToken(tokenValue);
    if (!token) {
      return NextResponse.json(
        { error: "Invalid or expired upload link" },
        { status: 404 }
      );
    }

    const recentDocs = await db
      .select()
      .from(documents)
      .where(eq(documents.uploadedBy, "public:" + token.id))
      .orderBy(desc(documents.createdAt));

    return NextResponse.json({
      valid: true,
      dealId: token.dealId,
      label: token.label,
      uploadCount: token.uploadCount,
      maxUploads: token.maxUploads,
      documents: recentDocs,
    });
  } catch (error) {
    console.error("Error validating upload token:", error);
    return NextResponse.json(
      { error: "Failed to validate upload link" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token: tokenValue } = await params;

  try {
    const token = await getValidToken(tokenValue);
    if (!token) {
      return NextResponse.json(
        { error: "Invalid or expired upload link" },
        { status: 404 }
      );
    }

    if (token.uploadCount >= (token.maxUploads || 50)) {
      return NextResponse.json(
        { error: "Upload limit reached for this link" },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "file is required" },
        { status: 400 }
      );
    }

    const validationError = validateFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const classification = await classifyDocument(file.name);

    const category = classification?.category || null;
    const folderId = await getTargetFolderId(token.dealId, category);

    const generatedName = generateFilename(
      classification?.documentType || "document",
      token.dealId,
      file.name
    );

    const buffer = Buffer.from(await file.arrayBuffer());

    const { fileId, webViewLink } = await uploadFileToDrive({
      folderId,
      fileName: generatedName,
      mimeType: file.type,
      fileBuffer: buffer,
    });

    const [insertedRow] = await db
      .insert(documents)
      .values({
        dealId: token.dealId,
        dealType: token.dealType,
        category,
        documentType: classification?.documentType || "document",
        originalFilename: file.name,
        filename: generatedName,
        mimeType: file.type,
        fileSize: file.size,
        driveFileId: fileId,
        fileUrl: webViewLink,
        uploadMethod: "public",
        uploadedBy: "public:" + token.id,
        uploadedByName: token.label || "Public Upload",
        status: "pending",
      })
      .returning();

    await db
      .update(uploadTokens)
      .set({ uploadCount: sql`upload_count + 1` })
      .where(eq(uploadTokens.id, token.id));

    // Log activity
    logActivity({
      applicationId: token.dealId,
      activityType: "document_uploaded",
      description: `Document uploaded via public link: ${file.name}`,
      newValue: { filename: generatedName, category, label: token.label },
      performedBy: "public:" + token.id,
      performedByName: token.label || "Public Upload",
    }).catch(() => {});

    return NextResponse.json({ success: true, document: insertedRow });
  } catch (error) {
    console.error("Error uploading document via public link:", error);
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    );
  }
}
