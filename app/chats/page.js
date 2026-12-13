import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { whenTime } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function ChatsPage() {
  const user = await requireUser("/chats");
  const threads = await query(
    `SELECT t.*,
            i.title, i.type, i.status,
            owner.name AS owner_name, other.name AS other_name,
            (SELECT body FROM messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_body,
            (SELECT created_at FROM messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_at
     FROM threads t
     JOIN items i ON i.id = t.item_id
     JOIN users owner ON owner.id = t.owner_id
     JOIN users other ON other.id = t.other_id
     WHERE t.owner_id = ? OR t.other_id = ?
     ORDER BY COALESCE(last_at, t.created_at) DESC`,
    [user.id, user.id]
  );

  return (
    <>
      <h1>Chats</h1>
      <p className="lead">Private conversations about an item. Phone numbers stay hidden.</p>

      {threads.length === 0 ? (
        <div className="empty">
          <p style={{ margin: "0 0 12px" }}>No conversations yet.</p>
          <Link href="/" className="btn btn-primary">
            Browse items
          </Link>
        </div>
      ) : (
        <div className="chat-list">
          {threads.map((t) => {
            const partner = t.owner_id === user.id ? t.other_name : t.owner_name;
            return (
              <Link key={t.id} href={`/chats/${t.id}`} className="chat-item">
                <span className="avatar">{partner.slice(0, 1).toUpperCase()}</span>
                <span className="grow">
                  <span className="row" style={{ gap: 8 }}>
                    <strong>{partner}</strong>
                    <span className={`tag ${t.type === "lost" ? "tag-lost" : "tag-found"}`}>
                      {t.type}
                    </span>
                    {t.status === "resolved" && <span className="tag tag-done">resolved</span>}
                  </span>
                  <span
                    className="muted truncate"
                    style={{ display: "block", fontSize: 13 }}
                  >
                    {t.title}
                  </span>
                  <span className="muted truncate" style={{ display: "block", fontSize: 13 }}>
                    {t.last_body || "No messages yet"}
                  </span>
                </span>
                <span className="muted" style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>
                  {t.last_at ? whenTime(t.last_at) : ""}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
