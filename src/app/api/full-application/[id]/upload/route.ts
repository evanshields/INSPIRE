import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { documents, fullApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { uploadFileToDrive, getTargetFolderId } from "@/lib/google-drive";
import { validateFile, generateFilename } from "@/lib/documents";
import { classifyDocument } from "@/lib/vault-agent";
import { logActivity } from "@/lib/db/audit";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Validate application exists and is in draft status
    const [app] = await db
      .select({ id: fullApplications.id, status: fullApplications.status })
      .from(fullApplications)
      .where(eq(fullApplications.id, id));

    if (!app) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    // Allow uploads for both draft and submitted applications
    if (app.status === "closed" || app.status === "withdrawn") {
      return NextResponse.json(
        { error: "Documents cannot be uploaded to closed applications" },
        { status: 400 }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Failed to parse upload. Ensure Content-Type is multipart/form-data." },
        { status: 400 }
      );
    }

    const file = formData.get("file") as File;
    const category = formData.get("category") as string | null;

    if (!file) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }

    const validationError = validateFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const classification = !category ? classifyDocument(file.name) : null;
    const resolvedCategory = category || classification?.category || null;

    const folderId = await getTargetFolderId(id, resolvedCategory);

    const generatedName = generateFilename(
      classification?.documentType || "document",
      id,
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
        dealId: id,
        dealType: "full",
        category: resolvedCategory,
        documentType: classification?.documentType || "document",
        originalFilename: file.name,
        filename: generatedName,
        mimeType: file.type,
        fileSize: file.size,
        driveFileId: fileId,
        fileUrl: webViewLink,
        uploadMethod: "borrower",
        uploadedBy: "applicant",
        uploadedByName: "Applicant",
        status: "pending",
      })
      .returning();

    // Log activity
    logActivity({
      applicationId: id,
      activityType: "document_uploaded",
      description: `Document uploaded: ${file.name}`,
      newValue: { filename: generatedName, category: resolvedCategory, originalFilename: file.name },
      performedBy: "applicant",
      performedByName: "Applicant",
    }).catch(() => {});

    return NextResponse.json({ success: true, document: insertedRow });
  } catch (error) {
    console.error("Error uploading document:", error);
    return NextResponse.json(
      { error: "Failed to upload document" },
      { status: 500 }
    );
  }
}
