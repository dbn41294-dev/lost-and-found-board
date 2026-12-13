import { randomUUID } from "node:crypto";
import { bindings } from "./db";

const TYPE_EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const EXT_TYPE = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export function photoExt(mime) {
  return TYPE_EXT[mime] || "";
}

// Photos go to the R2 bucket on the published site and to public/uploads locally.
export async function savePhoto(file, ext) {
  const key = `${randomUUID()}${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const env = await bindings();
  if (env?.FILES) {
    await env.FILES.put(key, bytes, {
      httpMetadata: { contentType: EXT_TYPE[ext] || "application/octet-stream" },
    });
  } else {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, key), bytes);
  }
  return key;
}

export async function readPhoto(key) {
  const env = await bindings();
  if (env?.FILES) {
    const object = await env.FILES.get(key);
    if (!object) return null;
    return {
      body: object.body,
      type: object.httpMetadata?.contentType || EXT_TYPE[key.slice(key.lastIndexOf("."))] || "",
    };
  }
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  try {
    const bytes = await fs.readFile(path.join(process.cwd(), "public", "uploads", key));
    return { body: bytes, type: EXT_TYPE[key.slice(key.lastIndexOf("."))] || "" };
  } catch {
    return null;
  }
}
