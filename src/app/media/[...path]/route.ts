import { readFile, stat } from "node:fs/promises";
import { join, normalize, sep, extname } from "node:path";
import { uploadRoot, MIME } from "@/server/storage";

// Serves locally stored uploads (used when Supabase Storage isn't configured). Path traversal safe.
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const root = normalize(uploadRoot());
  const full = normalize(join(root, ...path));
  if (!full.startsWith(root + sep) || !path.every((p) => /^[\w.-]+$/.test(p))) return new Response("Not found", { status: 404 });
  const type = MIME[extname(full).slice(1).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });
  try {
    await stat(full);
    return new Response(new Uint8Array(await readFile(full)), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
