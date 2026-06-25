/**
 * Storage abstraction: local filesystem in dev, Vercel Blob in production.
 */
import { put, del, head, list } from "@vercel/blob";
import { readFile, writeFile, unlink, mkdir } from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data", "clipboard");
const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");

export interface ClipboardEntry {
  code: string;
  type: "text" | "file";
  content: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  createdAt: number;
  expiresAt: number;
}

// ===== Index Management =====
async function loadIndexFromFS(): Promise<Record<string, ClipboardEntry>> {
  const indexPath = path.join(DATA_DIR, "index.json");
  try {
    return JSON.parse(await readFile(indexPath, "utf-8"));
  } catch {
    return {};
  }
}

async function saveIndexToFS(index: Record<string, ClipboardEntry>): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(path.join(DATA_DIR, "index.json"), JSON.stringify(index, null, 2));
}

// Vercel Blob index
async function loadIndexFromBlob(): Promise<Record<string, ClipboardEntry>> {
  try {
    const { blobs } = await list({ prefix: "clipboard-index" });
    if (blobs.length > 0) {
      const resp = await fetch(blobs[0].url);
      return await resp.json();
    }
  } catch { /* ignore */ }
  return {};
}

async function saveIndexToBlob(index: Record<string, ClipboardEntry>): Promise<void> {
  await put("clipboard-index/index.json", JSON.stringify(index), {
    access: "public",
    addRandomSuffix: false,
  });
}

// Auto-detect storage backend
function isVercelBlob(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export async function loadIndex(): Promise<Record<string, ClipboardEntry>> {
  if (isVercelBlob()) return loadIndexFromBlob();
  return loadIndexFromFS();
}

export async function saveIndex(index: Record<string, ClipboardEntry>): Promise<void> {
  if (isVercelBlob()) return saveIndexToBlob(index);
  return saveIndexToFS(index);
}

// ===== File Storage =====
export async function storeFile(
  code: string,
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{ path: string; url?: string }> {
  const ext = path.extname(fileName) || ".bin";
  const savedName = `${code}${ext}`;

  if (isVercelBlob()) {
    const blob = await put(`clipboard-files/${savedName}`, buffer, {
      access: "public",
      addRandomSuffix: false,
    });
    return { path: savedName, url: blob.url };
  }

  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, savedName), buffer);
  return { path: savedName };
}

export async function getFileUrl(code: string, fileName: string): Promise<string | null> {
  if (isVercelBlob()) {
    const { blobs } = await list({ prefix: `clipboard-files/${code}` });
    if (blobs.length > 0) return blobs[0].url;
    return null;
  }
  return null; // Local files served via API route
}

export async function getFileBuffer(fileName: string): Promise<Buffer | null> {
  if (isVercelBlob()) {
    const { blobs } = await list({ prefix: `clipboard-files/${fileName}` });
    if (blobs.length > 0) {
      const resp = await fetch(blobs[0].url);
      return Buffer.from(await resp.arrayBuffer());
    }
    return null;
  }
  try {
    return await readFile(path.join(UPLOADS_DIR, fileName));
  } catch {
    return null;
  }
}

export async function deleteFile(path_: string): Promise<void> {
  if (isVercelBlob()) {
    try {
      await del(`clipboard-files/${path_}`);
    } catch { /* ignore */ }
    return;
  }
  try {
    await unlink(path.join(UPLOADS_DIR, path_));
  } catch { /* ignore */ }
}

// ===== Cleanup =====
export async function cleanupExpired(index: Record<string, ClipboardEntry>): Promise<boolean> {
  const now = Date.now();
  let changed = false;
  for (const [code, entry] of Object.entries(index)) {
    if (now > entry.expiresAt) {
      if (entry.type === "file") await deleteFile(entry.content);
      delete index[code];
      changed = true;
    }
  }
  if (changed) await saveIndex(index);
  return changed;
}
