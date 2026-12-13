import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { one } from "./db";

const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function sign(value) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

// Compare two hex signatures without leaking the position of a mismatch.
function sameHex(a, b) {
  if (a.length !== b.length) return false;
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  if (x.length === 0 || x.length !== y.length) return false;
  return timingSafeEqual(x, y);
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
  if (!sameHex(sig, expected)) return null;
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
