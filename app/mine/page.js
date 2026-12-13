import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { when } from "@/lib/util";
import { deleteItem, reopenItem, resolveItem } from "../actions";

export const dynamic = "force-dynamic";

export default async function MyPostsPage() {
  const user = await requireUser("/mine");
  const items = await query(
    "SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC, id DESC",
    [user.id]
  );

  const claims = await query("SELECT item_id, COUNT(*) AS n FROM claims GROUP BY item_id");
  const claimCount = new Map(claims.map((row) => [row.item_id, row.n]));
  const messages = await query(
    "SELECT t.item_id, COUNT(*) AS n FROM messages m JOIN threads t ON t.id = m.thread_id GROUP BY t.item_id"
  );
  const messageCount = new Map(messages.map((row) => [row.item_id, row.n]));

  return (
    <>
      <div className="spread" style={{ marginBottom: 18 }}>
        <div>
          <h1>My posts</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            {items.length} {items.length === 1 ? "post" : "posts"}.
          </p>
        </div>
        <Link href="/new" className="btn btn-primary">
          + Post an item
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <p style={{ margin: "0 0 12px" }}>You have not posted anything yet.</p>
          <Link href="/new" className="btn btn-primary">
            Post your first item
          </Link>
        </div>
      ) : (
        <div className="stack">
          {items.map((item) => (
            <div key={item.id} className="panel">
              <div className="spread">
                <div style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 6, marginBottom: 6 }}>
                    <span className={`tag ${item.type === "lost" ? "tag-lost" : "tag-found"}`}>
                      {item.type}
                    </span>
                    <span className={`tag ${item.status === "open" ? "tag-done" : "tag-found"}`}>
                      {item.status}
                    </span>
                    {item.hidden === 1 && <span className="tag tag-hidden">hidden by admin</span>}
                  </div>
                  <Link href={`/items/${item.id}`}>
                    <strong>{item.title}</strong>
                  </Link>
                  <div className="meta">
                    📍 {item.place} · {when(item.event_date || item.created_at)} ·{" "}
                    {claimCount.get(item.id) || 0} claim(s) · {messageCount.get(item.id) || 0}{" "}
                    message(s)
                  </div>
                </div>
                <div className="row">
                  <Link href={`/items/${item.id}`} className="btn btn-sm">
                    Open
                  </Link>
                  {item.status === "open" ? (
                    <form action={resolveItem.bind(null, item.id)}>
                      <button className="btn btn-ok btn-sm" type="submit">
                        Resolved
                      </button>
                    </form>
                  ) : (
                    <form action={reopenItem.bind(null, item.id)}>
                      <button className="btn btn-sm" type="submit">
                        Reopen
                      </button>
                    </form>
                  )}
                  <form action={deleteItem.bind(null, item.id)}>
                    <button className="btn btn-danger btn-sm" type="submit">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
