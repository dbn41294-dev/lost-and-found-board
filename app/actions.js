"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, one, run, hashPassword, verifyPassword } from "@/lib/db";
import { photoExt, savePhoto } from "@/lib/uploads";
import { createSession, destroySession, currentUser, requireUser } from "@/lib/auth";
import { COLLEGE_DOMAIN, CATEGORIES } from "@/lib/config";

function text(formData, key) {
  return String(formData.get(key) || "").trim();
}

function back(pathname, message) {
  redirect(`${pathname}?error=${encodeURIComponent(message)}`);
}

/* ---------- account ---------- */

export async function signup(formData) {
  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const phone = text(formData, "phone");
  const password = String(formData.get("password") || "");

  if (!name || !email) back("/signup", "Enter your name and your college email.");
  if (password.length < 6) back("/signup", "The password needs at least 6 characters.");
  if (!email.endsWith("@" + COLLEGE_DOMAIN))
    back("/signup", `Only emails that end with @${COLLEGE_DOMAIN} can sign up.`);
  if (await one("SELECT id FROM users WHERE email = ?", [email]))
    back("/signup", "This email already has an account. Log in instead.");

  const info = await run(
    "INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'student')",
    [name, email, await hashPassword(password), phone]
  );
  await createSession(Number(info.lastId));
  redirect("/");
}

export async function login(formData) {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") || "");
  const next = text(formData, "next") || "/";
  const user = await one("SELECT * FROM users WHERE email = ?", [email]);
  if (!user || !(await verifyPassword(password, user.password_hash)))
    redirect(`/login?error=${encodeURIComponent("Wrong email or password.")}&next=${encodeURIComponent(next)}`);
  await createSession(Number(user.id));
  redirect(next.startsWith("/") ? next : "/");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function updateProfile(formData) {
  const user = await requireUser("/profile");
  const name = text(formData, "name");
  const phone = text(formData, "phone");
  if (!name) back("/profile", "Your name cannot be empty.");
  await run("UPDATE users SET name = ?, phone = ? WHERE id = ?", [name, phone, user.id]);
  revalidatePath("/profile");
  redirect("/profile?saved=1");
}

/* ---------- items ---------- */

export async function createItem(formData) {
  const user = await requireUser("/new");
  const type = formData.get("type") === "lost" ? "lost" : "found";
  const title = text(formData, "title");
  const description = text(formData, "description");
  const place = text(formData, "place");
  const eventDate = text(formData, "event_date");
  const category = CATEGORIES.includes(text(formData, "category"))
    ? text(formData, "category")
    : "Other";

  if (title.length < 3) back("/new", "Give the item a short title.");
  if (!place) back("/new", "Say where it was lost or found.");

  let photo = "";
  const file = formData.get("photo");
  if (file && typeof file === "object" && Number(file.size) > 0) {
    if (file.size > 5 * 1024 * 1024) back("/new", "The photo must be 5 MB or smaller.");
    const mime = String(file.type || "");
    const ext = photoExt(mime);
    if (!ext) back("/new", "The photo must be a JPG, PNG or WebP image.");
    photo = `/media/${await savePhoto(file, ext)}`;
  }

  const info = await run(
    `INSERT INTO items (user_id, type, title, description, category, place, event_date, photo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, type, title, description, category, place, eventDate, photo]
  );

  revalidatePath("/");
  redirect(`/items/${Number(info.lastId)}`);
}

export async function resolveItem(itemId) {
  const user = await requireUser("/");
  const item = await one("SELECT * FROM items WHERE id = ?", [Number(itemId)]);
  if (!item) redirect("/");
  if (item.user_id !== user.id && user.role !== "admin") redirect(`/items/${item.id}`);
  await run("UPDATE items SET status = 'resolved' WHERE id = ?", [Number(itemId)]);
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/");
  revalidatePath("/mine");
  redirect(`/items/${itemId}?done=1`);
}

export async function reopenItem(itemId) {
  const user = await requireUser("/");
  const item = await one("SELECT * FROM items WHERE id = ?", [Number(itemId)]);
  if (!item || (item.user_id !== user.id && user.role !== "admin")) redirect("/");
  await run("UPDATE items SET status = 'open' WHERE id = ?", [Number(itemId)]);
  revalidatePath(`/items/${itemId}`);
  redirect(`/items/${itemId}`);
}

export async function deleteItem(itemId) {
  const user = await requireUser("/");
  const item = await one("SELECT * FROM items WHERE id = ?", [Number(itemId)]);
  if (!item || (item.user_id !== user.id && user.role !== "admin")) redirect("/");
  const go = item.user_id === user.id ? "/mine" : "/admin";
  await run("DELETE FROM messages WHERE thread_id IN (SELECT id FROM threads WHERE item_id = ?)", [
    Number(itemId),
  ]);
  await run("DELETE FROM threads WHERE item_id = ?", [Number(itemId)]);
  await run("DELETE FROM claims WHERE item_id = ?", [Number(itemId)]);
  await run("DELETE FROM reports WHERE item_id = ?", [Number(itemId)]);
  await run("DELETE FROM items WHERE id = ?", [Number(itemId)]);
  revalidatePath("/");
  revalidatePath(go);
  redirect(go);
}

/* ---------- claims ---------- */

export async function claimItem(itemId, formData) {
  const user = await requireUser(`/items/${itemId}`);
  const item = await one("SELECT * FROM items WHERE id = ?", [Number(itemId)]);
  if (!item) redirect("/");
  if (item.user_id === user.id) back(`/items/${itemId}`, "This is your own post.");
  const answer = text(formData, "answer");
  const existing = await one("SELECT id FROM claims WHERE item_id = ? AND user_id = ?", [
    Number(itemId),
    user.id,
  ]);
  if (existing) {
    await run("UPDATE claims SET answer = ? WHERE id = ?", [answer, existing.id]);
  } else {
    await run("INSERT INTO claims (item_id, user_id, answer) VALUES (?, ?, ?)", [
      Number(itemId),
      user.id,
      answer,
    ]);
  }
  const thread = await openThread(item, user.id);
  redirect(`/chats/${thread}`);
}

export async function decideClaim(claimId, decision) {
  const user = await requireUser("/");
  const claim = await one("SELECT * FROM claims WHERE id = ?", [Number(claimId)]);
  if (!claim) redirect("/");
  const item = await one("SELECT * FROM items WHERE id = ?", [claim.item_id]);
  if (!item || (item.user_id !== user.id && user.role !== "admin")) redirect("/");
  if (decision === "reject") {
    await run("UPDATE claims SET status = 'rejected' WHERE id = ?", [claim.id]);
  } else {
    await run("UPDATE claims SET status = 'accepted' WHERE id = ?", [claim.id]);
    await run("UPDATE claims SET status = 'rejected' WHERE item_id = ? AND id != ?", [
      item.id,
      claim.id,
    ]);
    await run("UPDATE items SET status = 'resolved' WHERE id = ?", [item.id]);
  }
  revalidatePath(`/items/${item.id}`);
  redirect(`/items/${item.id}`);
}

/* ---------- chat ---------- */

async function openThread(item, otherId) {
  const existing = await one(
    "SELECT id FROM threads WHERE item_id = ? AND owner_id = ? AND other_id = ?",
    [item.id, item.user_id, otherId]
  );
  if (existing) return Number(existing.id);
  const info = await run("INSERT INTO threads (item_id, owner_id, other_id) VALUES (?, ?, ?)", [
    item.id,
    item.user_id,
    otherId,
  ]);
  return Number(info.lastId);
}

export async function startThread(itemId) {
  const user = await requireUser(`/items/${itemId}`);
  const item = await one("SELECT * FROM items WHERE id = ?", [Number(itemId)]);
  if (!item) redirect("/");
  if (item.user_id === user.id) redirect(`/items/${itemId}`);
  const id = await openThread(item, user.id);
  redirect(`/chats/${id}`);
}

export async function sendMessage(threadId, formData) {
  const user = await requireUser("/chats");
  const body = text(formData, "body");
  if (!body) redirect(`/chats/${threadId}`);
  const thread = await one("SELECT * FROM threads WHERE id = ?", [Number(threadId)]);
  if (!thread) redirect("/chats");
  if (thread.owner_id !== user.id && thread.other_id !== user.id) redirect("/chats");
  await run("INSERT INTO messages (thread_id, user_id, body) VALUES (?, ?, ?)", [
    thread.id,
    user.id,
    body.slice(0, 2000),
  ]);
  revalidatePath(`/chats/${threadId}`);
  redirect(`/chats/${threadId}`);
}

/* ---------- reports and moderation ---------- */

export async function reportItem(itemId, formData) {
  const user = await requireUser(`/items/${itemId}`);
  const reason = text(formData, "reason") || "No reason given";
  await run("INSERT INTO reports (item_id, user_id, reason) VALUES (?, ?, ?)", [
    Number(itemId),
    user.id,
    reason.slice(0, 500),
  ]);
  redirect(`/items/${itemId}?reported=1`);
}

export async function toggleHidden(itemId) {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/");
  const item = await one("SELECT hidden FROM items WHERE id = ?", [Number(itemId)]);
  if (!item) redirect("/admin");
  await run("UPDATE items SET hidden = ? WHERE id = ?", [item.hidden ? 0 : 1, Number(itemId)]);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function closeReport(reportId) {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/");
  await run("UPDATE reports SET resolved = 1 WHERE id = ?", [Number(reportId)]);
  revalidatePath("/admin");
  redirect("/admin");
}
