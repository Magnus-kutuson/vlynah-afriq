import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Uploaded files are stored on disk OUTSIDE the public folder:
//   uploads/products  – product photos (served to everyone via /media/products/…)
//   uploads/receipts  – payment receipts (served only to a signed-in admin)
// For hosting, point UPLOADS_DIR at a persistent disk, or swap this file for
// cloud storage later without changing the rest of the code.

// Scoped to the uploads folder so the build doesn't copy the whole project into
// the server bundle ("dynamic filesystem access" warning). UPLOADS_DIR is read at
// runtime only, so the build ignores it.
const ROOT = process.env.UPLOADS_DIR
  ? path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR)
  : path.join(process.cwd(), "uploads");

export type UploadKind = "products" | "receipts";

const RULES: Record<UploadKind, { maxBytes: number; types: FileType[] }> = {
  products: { maxBytes: 5 * 1024 * 1024, types: ["jpg", "png", "webp"] },
  receipts: { maxBytes: 5 * 1024 * 1024, types: ["jpg", "png", "webp", "pdf"] },
};

type FileType = "jpg" | "png" | "webp" | "pdf";

export const CONTENT_TYPES: Record<FileType, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/** Works out the real file type from its first bytes, not from its name. */
function sniff(bytes: Uint8Array): FileType | null {
  const b = bytes;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  )
    return "webp";
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "pdf";
  return null;
}

export type SaveResult = { ok: true; name: string } | { ok: false; error: string };

/** Saves an uploaded file and returns its stored name (random, never the user's file name). */
export async function saveUpload(kind: UploadKind, file: File): Promise<SaveResult> {
  const rule = RULES[kind];
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > rule.maxBytes) {
    return { ok: false, error: `The file is too large (max ${Math.round(rule.maxBytes / 1024 / 1024)} MB).` };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type || !rule.types.includes(type)) {
    return { ok: false, error: `Please upload a ${rule.types.map((t) => t.toUpperCase()).join(", ")} file.` };
  }
  const name = `${Date.now()}-${randomBytes(8).toString("hex")}.${type}`;
  const dir = path.join(ROOT, kind);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return { ok: true, name };
}

const SAFE_NAME = /^[0-9]+-[0-9a-f]{16}\.(jpg|png|webp|pdf)$/;

/** Reads a stored file. Returns null if the name is not one we created. */
export async function readUpload(kind: UploadKind, name: string) {
  if (!SAFE_NAME.test(name)) return null;
  try {
    const data = await readFile(path.join(ROOT, kind, name));
    const ext = name.split(".").pop() as FileType;
    return { data, contentType: CONTENT_TYPES[ext] };
  } catch {
    return null;
  }
}

export async function deleteUpload(kind: UploadKind, name: string) {
  if (!SAFE_NAME.test(name)) return;
  await unlink(path.join(ROOT, kind, name)).catch(() => {});
}

/** Public web path for a stored product photo. */
export function productImagePath(name: string) {
  return `/media/products/${name}`;
}
