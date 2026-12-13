import Link from "next/link";
import { one, query } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/config";
import ItemCard from "./components/ItemCard";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || "").trim();
  const type = ["lost", "found"].includes(sp.type) ? sp.type : "all";
  const status = ["open", "resolved", "all"].includes(sp.status) ? sp.status : "open";
  const user = await currentUser();

  const where = ["i.hidden = 0"];
  const args = [];
  if (q) {
    where.push("(i.title LIKE ? OR i.description LIKE ? OR i.place LIKE ? OR i.category LIKE ?)");
    const like = `%${q}%`;
    args.push(like, like, like, like);
  }
  if (type !== "all") {
    where.push("i.type = ?");
    args.push(type);
  }
  if (status !== "all") {
    where.push("i.status = ?");
    args.push(status === "open" ? "open" : "resolved");
  }

  const items = await query(
    `SELECT i.*, u.name AS owner_name
     FROM items i JOIN users u ON u.id = i.user_id
     WHERE ${where.join(" AND ")}
     ORDER BY i.created_at DESC, i.id DESC
     LIMIT 60`,
    args
  );

  const counts = await one(
    `SELECT SUM(type = 'lost') AS lost, SUM(type = 'found') AS found,
            SUM(status = 'open') AS open
     FROM items WHERE hidden = 0`
  );

  const link = (patch) => {
    const next = new URLSearchParams();
    const merged = { q, type, status, ...patch };
    if (merged.q) next.set("q", merged.q);
    if (merged.type && merged.type !== "all") next.set("type", merged.type);
    if (merged.status && merged.status !== "open") next.set("status", merged.status);
    const s = next.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <>
      <div className="spread" style={{ marginBottom: 18 }}>
        <div>
          <h1>Lost something on campus?</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            Post it here, or post what you found. Then talk to the person directly.
          </p>
        </div>
        <Link href={user ? "/new" : "/signup"} className="btn btn-primary">
          + Post an item
        </Link>
      </div>

      <form action="/" className="searchbar">
        <input
          className="input"
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by item, place or category…"
          aria-label="Search items"
        />
        {type !== "all" && <input type="hidden" name="type" value={type} />}
        {status !== "open" && <input type="hidden" name="status" value={status} />}
        <button className="btn btn-primary" type="submit">
          Search
        </button>
      </form>

      <div className="filters">
        <Link href={link({ type: "all" })} className={`chip ${type === "all" ? "on" : ""}`}>
          All
        </Link>
        <Link href={link({ type: "lost" })} className={`chip ${type === "lost" ? "on" : ""}`}>
          Lost ({counts.lost || 0})
        </Link>
        <Link href={link({ type: "found" })} className={`chip ${type === "found" ? "on" : ""}`}>
          Found ({counts.found || 0})
        </Link>
        <span style={{ width: 8 }} />
        <Link
          href={link({ status: status === "resolved" ? "open" : "resolved" })}
          className={`chip ${status === "resolved" ? "on" : ""}`}
        >
          {status === "resolved" ? "Showing resolved" : "Resolved"}
        </Link>
        <Link href={link({ status: "all" })} className={`chip ${status === "all" ? "on" : ""}`}>
          Everything
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <p style={{ margin: "0 0 12px" }}>
            {q ? `No item matches “${q}”.` : "No posts here yet."}
          </p>
          <Link href={user ? "/new" : "/signup"} className="btn btn-primary">
            Post the first item
          </Link>
        </div>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}

      <p className="muted" style={{ marginTop: 26, fontSize: 12.5 }}>
        Categories: {CATEGORIES.join(" · ")}
      </p>
    </>
  );
}
