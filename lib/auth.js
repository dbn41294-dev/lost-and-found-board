import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { one } from "./db";

const SECRET = process.env.SESSION_SECRET || "change-this-secret";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function sign(value) {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}

export async function createSession(userId) {
  const raw = `${userId}.${Date.now() + MAX_AGE * 1000}`;
  const token = `${raw}.${sign(raw)}`;
  const jar = await cookies();
  jar.set("sid", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete("sid");
}

export async function currentUser() {
  const jar = await cookies();
  const token = jar.get("sid")?.value;
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const expected = sign(`${id}.${exp}`);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  const row = await one("SELECT id, name, email, phone, role FROM users WHERE id = ?", [
    Number(id),
  ]);
  return row ? { ...row } : null;
}

export async function requireUser(next = "/") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
