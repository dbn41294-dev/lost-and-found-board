import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { whenTime } from "@/lib/util";
import { sendMessage } from "../../actions";
import AutoRefresh from "../../components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }) {
  const { id } = await params;
  const user = await requireUser(`/chats/${id}`);
  const thread = await one(
    `SELECT t.*, i.title, i.type, i.status, i.id AS item_id,
            owner.name AS owner_name, other.name AS other_name,
            owner.phone AS owner_phone, other.phone AS other_phone
     FROM threads t
     JOIN items i ON i.id = t.item_id
     JOIN users owner ON owner.id = t.owner_id
     JOIN users other ON other.id = t.other_id
     WHERE t.id = ?`,
    [Number(id)]
  );
  if (!thread) notFound();
  if (thread.owner_id !== user.id && thread.other_id !== user.id) redirect("/chats");

  const partnerName = thread.owner_id === user.id ? thread.other_name : thread.owner_name;
  const partnerPhone = thread.owner_id === user.id ? thread.other_phone : thread.owner_phone;
  const messages = await query(
    `SELECT m.*, u.name FROM messages m JOIN users u ON u.id = m.user_id
     WHERE m.thread_id = ? ORDER BY m.id ASC`,
    [thread.id]
  );

  return (
    <>
      <p style={{ margin: "0 0 12px" }}>
        <Link href="/chats" className="muted">
          ← All chats
        </Link>
      </p>

      <div className="spread" style={{ marginBottom: 14 }}>
        <div>
          <h1 style={{ fontSize: 21 }}>{partnerName}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
            About:{" "}
            <Link href={`/items/${thread.item_id}`} style={{ textDecoration: "underline" }}>
              {thread.type === "lost" ? "Lost" : "Found"} · {thread.title}
            </Link>
            {partnerPhone ? ` · Phone: ${partnerPhone}` : ""}
          </p>
        </div>
        {thread.status === "resolved" && <span className="tag tag-found">resolved</span>}
      </div>

      <div className="thread">
        <div className="messages">
          {messages.length === 0 && (
            <p className="muted" style={{ textAlign: "center", fontSize: 14 }}>
              Say hello and describe the item.
            </p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`bubble ${m.user_id === user.id ? "mine" : ""}`}>
              {m.body}
              <span className="stamp">{whenTime(m.created_at)}</span>
            </div>
          ))}
        </div>
        <form action={sendMessage.bind(null, thread.id)} className="composer">
          <input
            className="input"
            name="body"
            placeholder="Write a message…"
            autoComplete="off"
            required
            maxLength={2000}
            aria-label="Message"
          />
          <button className="btn btn-primary" type="submit">
            Send
          </button>
        </form>
      </div>
      <p className="hint">New messages appear within a few seconds.</p>
      <AutoRefresh seconds={5} />
    </>
  );
}
