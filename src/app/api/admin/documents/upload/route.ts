import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/audit";
import { uploadFileToDrive, getTargetFolderId } from "@/lib/google-drive";
import { validateFile, generateFilename } from "@/lib/documents";
import { classifyDocument } from "@/lib/vault-agent";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (parseError) {
      console.error("FormData parse error:", parseError);
      return NextResponse.json(
        { error: "Failed to parse upload. Ensure Content-Type is multipart/form-data." },
        { status: 400 }
      );
    }
    const file = formData.get("file") as File;
    const dealId = formData.get("dealId") as string;
    const dealType = formData.get("dealType") as string;
    const category = formData.get("category") as string | null;
    const documentType = formData.get("documentType") as string | null;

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

    let classification: { category?: string; documentType?: string } | null =
      null;
    if (!category) {
      classification = classifyDocument(file.name);
    }

    const resolvedCategory = category || classification?.category || null;

    const folderId = await getTargetFolderId(dealId, resolvedCategory);

    const generatedName = generateFilename(
      documentType || classification?.documentType || "document",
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
        category: resolvedCategory,
        documentType: documentType || classification?.documentType || "document",
        originalFilename: file.name,
        filename: generatedName,
        mimeType: file.type,
        fileSize: file.size,
        driveFileId: fileId,
        fileUrl: webViewLink,
        uploadMethod: "admin",
        uploadedBy: user.email,
        uploadedByName:
          [user.firstName, user.lastName].filter(Boolean).join(" ") ||
          user.email,
        status: "pending",
      })
      .returning();

    await logActivity({
      applicationId: dealId,
      activityType: "document_uploaded",
      description: "Document uploaded: " + file.name,
      newValue: { filename: generatedName, category: resolvedCategory },
      performedBy: user.email,
      performedByName:
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.email,
    });

    return NextResponse.json({ success: true, document: insertedRow });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error uploading document:", message, error);
    return NextResponse.json(
      { error: `Failed to upload document: ${message}` },
      { status: 500 }
    );
  }
}
