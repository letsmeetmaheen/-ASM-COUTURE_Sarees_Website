import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "video/mp4": "mp4", "video/webm": "webm" };
export const uploadRoot = () => process.env.UPLOAD_DIR || join(process.cwd(), "uploads");
export const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", mp4: "video/mp4", webm: "video/webm" };
const MAX_IMAGE = 8 * 1024 * 1024, MAX_VIDEO = 50 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(4, 12).toString().startsWith("ftypavif")) return "image/avif";
  if (buf.subarray(4, 8).toString() === "ftyp") return "video/mp4";
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

/** Validates by magic bytes (not the client-declared type), renames randomly, stores in Supabase Storage or locally. */
export async function storeUpload(file: File, folder: "products" | "references" | "content", allowVideo = false): Promise<string> {
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !ALLOWED[type]) throw new Error("Unsupported file type. Use JPG, PNG, WebP or AVIF" + (allowVideo ? ", or MP4/WebM video." : "."));
  const isVideo = type.startsWith("video/");
  if (isVideo && !allowVideo) throw new Error("Videos aren't accepted here.");
  if (buf.length > (isVideo ? MAX_VIDEO : MAX_IMAGE)) throw new Error(`File too large (max ${isVideo ? 50 : 8} MB).`);
  const name = `${folder}/${Date.now()}-${randomBytes(8).toString("hex")}.${ALLOWED[type]}`;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY, bucket = process.env.SUPABASE_STORAGE_BUCKET || "media";
  if (url && key) {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${name}`, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": type, "x-upsert": "false", "cache-control": "31536000" }, body: buf,
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    return `${url}/storage/v1/object/public/${bucket}/${name}`;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "true")
    throw new Error("Storage is not configured (set Supabase Storage env vars, or ALLOW_LOCAL_UPLOADS=true on a single server with a persistent disk).");
  const root = uploadRoot();
  await mkdir(join(root, folder), { recursive: true });
  await writeFile(join(root, name), buf);
  return `/media/${name}`;
}
