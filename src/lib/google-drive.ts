// ─── Google Drive Integration ────────────────────────────────────────────────
// Service account auth, folder management, file upload/delete.

import { google, drive_v3 } from "googleapis";
import { Readable } from "stream";
import { DRIVE_SUBFOLDERS, getSubfolderForCategory } from "./documents";

// ─── Client ──────────────────────────────────────────────────────────────────

let driveClient: drive_v3.Drive | null = null;

export function getGoogleDriveClient(): drive_v3.Drive {
  if (driveClient) return driveClient;

  // Support both file path (VPS) and inline JSON (Vercel)
  const keyFilePath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE;
  const keyJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_JSON;

  if (!keyFilePath && !keyJson) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY_FILE or GOOGLE_SERVICE_ACCOUNT_KEY_JSON environment variable is required");
  }

  const auth = keyJson
    ? new google.auth.GoogleAuth({
        credentials: JSON.parse(keyJson),
        scopes: ["https://www.googleapis.com/auth/drive"],
      })
    : new google.auth.GoogleAuth({
        keyFile: keyFilePath!,
        scopes: ["https://www.googleapis.com/auth/drive"],
      });

  driveClient = google.drive({ version: "v3", auth });
  return driveClient;
}

function getRootFolderId(): string {
  const id = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  if (!id) throw new Error("GOOGLE_DRIVE_ROOT_FOLDER_ID environment variable is not set");
  return id;
}

// ─── Folder Management ───────────────────────────────────────────────────────

// Cache: dealId → { parentFolderId, subfolders: { name → folderId } }
const folderCache = new Map<
  string,
  { parentId: string; subfolders: Record<string, string> }
>();

/**
 * Ensure the deal folder structure exists in Google Drive.
 * Creates: /INSPIRE/Deals/[DealID]_[Address]/01_Borrower_Docs/...
 * Returns the subfolder ID map.
 */
export async function ensureDealFolder(
  dealId: string,
  propertyAddress?: string
): Promise<{ parentId: string; subfolders: Record<string, string> }> {
  // Check cache
  const cached = folderCache.get(dealId);
  if (cached) return cached;

  const drive = getGoogleDriveClient();
  const rootId = getRootFolderId();

  // 1. Ensure "Deals" folder under root
  const dealsFolderId = await findOrCreateFolder(drive, "Deals", rootId);

  // 2. Create or find deal-specific folder
  const cleanAddress = (propertyAddress || "").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
  const dealFolderName = cleanAddress
    ? `${dealId}_${cleanAddress}`.slice(0, 100)
    : dealId;
  const dealFolderId = await findOrCreateFolder(drive, dealFolderName, dealsFolderId);

  // 3. Create subfolders
  const subfolders: Record<string, string> = {};
  for (const sub of DRIVE_SUBFOLDERS) {
    subfolders[sub] = await findOrCreateFolder(drive, sub, dealFolderId);
  }

  const result = { parentId: dealFolderId, subfolders };
  folderCache.set(dealId, result);
  return result;
}

async function findOrCreateFolder(
  drive: drive_v3.Drive,
  name: string,
  parentId: string
): Promise<string> {
  // Search for existing folder
  const res = await drive.files.list({
    q: `name='${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: "files(id)",
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  if (res.data.files && res.data.files.length > 0) {
    return res.data.files[0].id!;
  }

  // Create folder
  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id",
    supportsAllDrives: true,
  });

  return created.data.id!;
}

// ─── File Operations ─────────────────────────────────────────────────────────

export interface UploadResult {
  fileId: string;
  webViewLink: string;
}

/**
 * Upload a file to Google Drive.
 */
export async function uploadFileToDrive(params: {
  folderId: string;
  fileName: string;
  mimeType: string;
  fileBuffer: Buffer;
}): Promise<UploadResult> {
  const drive = getGoogleDriveClient();

  const stream = new Readable();
  stream.push(params.fileBuffer);
  stream.push(null);

  const res = await drive.files.create({
    requestBody: {
      name: params.fileName,
      parents: [params.folderId],
    },
    media: {
      mimeType: params.mimeType,
      body: stream,
    },
    fields: "id, webViewLink",
    supportsAllDrives: true,
  });

  // Make file viewable by anyone with the link
  await drive.permissions.create({
    fileId: res.data.id!,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
    supportsAllDrives: true,
  });

  return {
    fileId: res.data.id!,
    webViewLink: res.data.webViewLink || `https://drive.google.com/file/d/${res.data.id}/view`,
  };
}

/**
 * Delete a file from Google Drive.
 */
export async function deleteFileFromDrive(fileId: string): Promise<void> {
  const drive = getGoogleDriveClient();
  await drive.files.delete({
    fileId,
    supportsAllDrives: true,
  });
}

/**
 * Get the target subfolder ID for a document category.
 */
export async function getTargetFolderId(
  dealId: string,
  category: string | null,
  propertyAddress?: string
): Promise<string> {
  const { subfolders } = await ensureDealFolder(dealId, propertyAddress);
  const folderName = getSubfolderForCategory(category);
  return subfolders[folderName] || subfolders["05_Internal"];
}
