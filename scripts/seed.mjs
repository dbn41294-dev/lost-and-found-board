// Demo data for a fresh database. Run once: node scripts/seed.mjs
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import path from "node:path";

const db = new DatabaseSync(path.join(process.cwd(), "data", "app.db"));

function hash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const users = [
  ["Aisha Khan", "aisha@anurag.edu.in", "student"],
  ["Rahul Menon", "rahul@anurag.edu.in", "student"],
  ["Sara Iqbal", "sara@anurag.edu.in", "student"],
];

for (const [name, email, role] of users) {
  if (!db.prepare("SELECT id FROM users WHERE email = ?").get(email)) {
    db.prepare(
      "INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, '', ?)"
    ).run(name, email, hash("student123"), role);
  }
}

const id = (email) =>
  db.prepare("SELECT id FROM users WHERE email = ?").get(email).id;

const items = [
  [
    id("aisha@anurag.edu.in"),
    "lost",
    "Black wallet with a red zip",
    "Small black wallet. It has a red zip and my library card inside. Please contact me if you see it.",
    "Wallet / Money",
    "Library, 2nd floor",
    "2026-12-10",
  ],
  [
    id("rahul@anurag.edu.in"),
    "found",
    "Blue water bottle near the canteen",
    "Found a blue steel bottle with a sticker of a mountain on it. It is with the canteen counter now.",
    "Other",
    "Main canteen",
    "2026-12-11",
  ],
  [
    id("sara@anurag.edu.in"),
    "lost",
    "Student ID card (Sara Iqbal)",
    "I lost my ID card somewhere between the bus stop and Block C. It has a lanyard with yellow stripes.",
    "ID card / Documents",
    "Block C corridor",
    "2026-12-12",
  ],
  [
    id("rahul@anurag.edu.in"),
    "found",
    "Set of keys with a green tag",
    "Three keys on a ring with a green plastic tag. Found on a bench near the sports ground.",
    "Keys",
    "Sports ground bench",
    "2026-12-12",
  ],
];

for (const row of items) {
  const exists = db
    .prepare("SELECT id FROM items WHERE user_id = ? AND title = ?")
    .get(row[0], row[2]);
  if (!exists) {
    db.prepare(
      `INSERT INTO items (user_id, type, title, description, category, place, event_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(...row);
  }
}

console.log("Demo data ready. Login: aisha@anurag.edu.in / student123");
