import { readPhoto } from "@/lib/uploads";

export const dynamic = "force-dynamic";

const FALLBACK = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(request, ctx) {
  const { key } = await ctx.params;
  const name = String(key || "").replace(/[^A-Za-z0-9._-]/g, "");
  if (!name || name.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const file = await readPhoto(name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body, {
    headers: {
      "content-type": file.type || FALLBACK[name.slice(name.lastIndexOf("."))] || "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
