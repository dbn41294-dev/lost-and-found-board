import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { COLLEGE_DOMAIN } from "./config";
import { checkAdminPassword } from "./env-check";

/* ---------- passwords ---------- */

async function pbkdf2(password, salt, rounds) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: rounds, hash: "SHA-256" },
    key,
    256
  );
  return Buffer.from(bits).toString("hex");
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `pbkdf2$100000$${salt}$${await pbkdf2(password, salt, 100000)}`;
}

function same(a, b) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  if (x.length !== y.length || x.length === 0) return false;
  return timingSafeEqual(x, y);
}

export async function verifyPassword(password, stored) {
  if (!stored) return false;
  if (stored.startsWith("pbkdf2$")) {
    const [, rounds, salt, hash] = stored.split("$");
    return same(await pbkdf2(password, salt, Number(rounds)), hash);
  }
  // Older local rows use the scrypt format salt:hash.
  if (stored.includes(":")) {
    const [salt, hash] = stored.split(":");
    return same(scryptSync(password, salt, 64).toString("hex"), hash);
  }
  return false;
}

/* ---------- schema ---------- */

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'student',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Other',
    place TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL DEFAULT '',
    photo TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    hidden INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS threads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    owner_id INTEGER NOT NULL,
    other_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (item_id, owner_id, other_id)
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    answer TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    resolved INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
];

/* ---------- stores ---------- */

// On the published site the Cloudflare bindings give us D1 and R2.
async function cloudflareEnv() {
  try {
    const mod = await import("@opennextjs/cloudflare");
    if (typeof mod.getCloudflareContext !== "function") return null;
    const ctx = await mod.getCloudflareContext({ async: true });
    return ctx?.env?.DB ? ctx.env : null;
  } catch {
    return null;
  }
}

function d1Store(env) {
  const d1 = env.DB;
  const query = async (sql, params = []) =>
    (await d1.prepare(sql).bind(...params).all()).results || [];
  const one = async (sql, params = []) => (await query(sql, params))[0] ?? null;
  const run = async (sql, params = []) => {
    const meta = (await d1.prepare(sql).bind(...params).run()).meta || {};
    return { changes: meta.changes ?? 0, lastId: meta.last_row_id ?? 0 };
  };
  const db = { env, query, one, run };
  db.ready = async () => {
    for (const sql of SCHEMA) await d1.prepare(sql).run();
    await seedAdmin(db);
  };
  return db;
}

async function localStore() {
  const { DatabaseSync } = await import("node:sqlite");
  const fs = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const sqlite = new DatabaseSync(path.join(dir, "app.db"));
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = OFF;");
  const query = (sql, params = []) => sqlite.prepare(sql).all(...params).map((r) => ({ ...r }));
  const one = (sql, params = []) => {
    const row = sqlite.prepare(sql).get(...params);
    return row ? { ...row } : null;
  };
  const run = (sql, params = []) => {
    const res = sqlite.prepare(sql).run(...params);
    return { changes: Number(res.changes), lastId: Number(res.lastInsertRowid) };
  };
  const db = { env: null, query, one, run };
  db.ready = async () => {
    for (const sql of SCHEMA) sqlite.exec(sql);
    await seedAdmin(db);
  };
  return db;
}

async function seedAdmin(db) {
  // Never create the admin account with the example password.
  checkAdminPassword();
  const adminEmail = (
    process.env.ADMIN_EMAIL || `admin@${COLLEGE_DOMAIN}`
  ).toLowerCase();
  const exists = await db.one("SELECT id FROM users WHERE email = ?", [adminEmail]);
  if (exists) return;
  try {
    await db.run(
      "INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)",
      ["Admin Desk", adminEmail, await hashPassword(process.env.ADMIN_PASSWORD), "", "admin"]
    );
  } catch {
    // Another request made the account at the same moment.
  }
}

let storePromise;
let readyPromise;

async function open() {
  const env = await cloudflareEnv();
  return env ? d1Store(env) : localStore();
}

async function ready() {
  if (!storePromise) storePromise = open();
  const db = await storePromise;
  if (!readyPromise) readyPromise = db.ready();
  await readyPromise;
  return db;
}

/* ---------- queries ---------- */

export async function query(sql, params = []) {
  return (await ready()).query(sql, params);
}

export async function one(sql, params = []) {
  return (await ready()).one(sql, params);
}

export async function run(sql, params = []) {
  return (await ready()).run(sql, params);
}

// The Cloudflare bindings (D1, R2), or null when running locally.
export async function bindings() {
  return (await ready()).env;
}
