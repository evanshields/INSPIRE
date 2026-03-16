import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { documents, borrowerSessions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { uploadFileToDrive, getTargetFolderId } from "@/lib/google-drive";
import { validateFile, generateFilename } from "@/lib/documents";
import { classifyDocument } from "@/lib/vault-agent";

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
  if (session.isUsed === false) return null;

  return session;
}

export async function POST(request: NextRequest) {
  const session = await getBorrowerFromSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const dealId = formData.get("dealId") as string;
    const dealType = formData.get("dealType") as string;

    if (!file || !dealId || !dealType) {
      return NextResponse.json(
        { error: "file, dealId, and dealType are required" },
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
    const folderId = await getTargetFolderId(dealId, category);

    const generatedName = generateFilename(
      classification?.documentType || "document",
      dealId,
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
        dealId,
        dealType,
        category,
        documentType: classification?.documentType || "document",
        originalFilename: file.name,
        filename: generatedName,
        mimeType: file.type,
        fileSize: file.size,
        driveFileId: fileId,
        fileUrl: webViewLink,
        uploadMethod: "portal",
        uploadedBy: session.email,
        uploadedByName: session.email,
        status: "pending",
      })
      .returning();

    return NextResponse.json({ success: true, document: insertedRow });
  } catch (error) {
    console.error("Error uploading borrower document:", error);
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    );
  }
}
