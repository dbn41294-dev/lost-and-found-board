import Link from "next/link";
import { notFound } from "next/navigation";
import { one, query } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { when, whenTime } from "@/lib/util";
import {
  claimItem,
  decideClaim,
  deleteItem,
  reopenItem,
  reportItem,
  resolveItem,
  startThread,
  toggleHidden,
} from "../../actions";

export const dynamic = "force-dynamic";

export default async function ItemPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const item = await one(
    `SELECT i.*, u.name AS owner_name, u.phone AS owner_phone, u.email AS owner_email
     FROM items i JOIN users u ON u.id = i.user_id WHERE i.id = ?`,
    [Number(id)]
  );
  if (!item) notFound();

  const user = await currentUser();
  const isOwner = user && user.id === item.user_id;
  const isAdmin = user && user.role === "admin";
  if (item.hidden && !isOwner && !isAdmin) notFound();

  const claims = isOwner || isAdmin
    ? await query(
        `SELECT c.*, u.name, u.email FROM claims c JOIN users u ON u.id = c.user_id
         WHERE c.item_id = ? ORDER BY c.created_at DESC`,
        [item.id]
      )
    : [];

  const myClaim = user
    ? await one("SELECT * FROM claims WHERE item_id = ? AND user_id = ?", [item.id, user.id])
    : null;

  return (
    <>
      <p style={{ margin: "0 0 14px" }}>
        <Link href="/" className="muted">
          ← Back to all items
        </Link>
      </p>

      {sp.reported && <div className="alert alert-ok">Thank you. An admin will look at this post.</div>}
      {sp.done && <div className="alert alert-ok">This item is marked as resolved. Good news!</div>}

      <div className="detail">
        <div>
          <div className="detail-img">
            {item.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.photo} alt={item.title} />
            ) : (
              <span>📦</span>
            )}
          </div>
          <div className="panel" style={{ marginTop: 16 }}>
            <div className="row" style={{ gap: 8, marginBottom: 8 }}>
              <span className={`tag ${item.type === "lost" ? "tag-lost" : "tag-found"}`}>
                {item.type}
              </span>
              {item.status === "resolved" && <span className="tag tag-done">resolved</span>}
              {item.hidden === 1 && <span className="tag tag-hidden">hidden</span>}
            </div>
            <h1 style={{ marginBottom: 10 }}>{item.title}</h1>
            <p style={{ whiteSpace: "pre-wrap", marginTop: 0 }}>
              {item.description || "No description."}
            </p>
            <dl className="facts">
              <dt>Category</dt>
              <dd>{item.category}</dd>
              <dt>Place</dt>
              <dd>{item.place}</dd>
              <dt>{item.type === "lost" ? "Lost on" : "Found on"}</dt>
              <dd>{when(item.event_date) || "Not given"}</dd>
              <dt>Posted by</dt>
              <dd>{isOwner ? "You" : item.owner_name}</dd>
              <dt>Posted</dt>
              <dd>{whenTime(item.created_at)}</dd>
            </dl>
          </div>
        </div>

        <div>
          {!user && (
            <div className="panel">
              <h2>Talk to the poster</h2>
              <p className="muted" style={{ fontSize: 14 }}>
                Log in with your college email to see the details and start a private chat.
              </p>
              <Link href={`/login?next=/items/${item.id}`} className="btn btn-primary">
                Log in
              </Link>
            </div>
          )}

          {user && !isOwner && (
            <div className="panel">
              <h2>
                {item.type === "lost" ? "Did you find this item?" : "Is this yours?"}
              </h2>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
                Chat in the app. Your phone number stays private.
              </p>
              <form action={startThread.bind(null, item.id)}>
                <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
                  Contact {item.owner_name}
                </button>
              </form>

              <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "16px 0" }} />

              <h2 style={{ fontSize: 15 }}>Claim this item</h2>
              <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
                Say something only the owner knows. Example: a scratch, a sticker, the wallpaper.
              </p>
              <form action={claimItem.bind(null, item.id)} className="stack">
                <textarea
                  className="textarea"
                  name="answer"
                  required
                  style={{ minHeight: 80 }}
                  defaultValue={myClaim ? myClaim.answer : ""}
                  placeholder="How do we know it is yours?"
                />
                <button className="btn" type="submit">
                  {myClaim ? "Update my claim" : "Send my claim"}
                </button>
              </form>
              {myClaim && (
                <p className="hint">
                  Your claim is <strong>{myClaim.status}</strong>.
                </p>
              )}
            </div>
          )}

          {(isOwner || isAdmin) && (
            <>
              {isOwner && (
                <div className="panel">
                  <h2>Your controls</h2>
                  <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
                    Mark it resolved when the item is back with its owner.
                  </p>
                  <div className="row">
                    {item.status === "open" ? (
                      <form action={resolveItem.bind(null, item.id)}>
                        <button className="btn btn-ok" type="submit">
                          Mark as resolved
                        </button>
                      </form>
                    ) : (
                      <form action={reopenItem.bind(null, item.id)}>
                        <button className="btn" type="submit">
                          Reopen
                        </button>
                      </form>
                    )}
                    <form action={deleteItem.bind(null, item.id)}>
                      <button className="btn btn-danger" type="submit">
                        Delete post
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {isAdmin && !isOwner && (
                <div className="panel">
                  <h2>Admin</h2>
                  <div className="row">
                    <form action={toggleHidden.bind(null, item.id)}>
                      <button className="btn" type="submit">
                        {item.hidden ? "Unhide post" : "Hide post"}
                      </button>
                    </form>
                    <form action={deleteItem.bind(null, item.id)}>
                      <button className="btn btn-danger" type="submit">
                        Delete post
                      </button>
                    </form>
                  </div>
                </div>
              )}

              <div className="panel">
                <h2>Claims ({claims.length})</h2>
                {claims.length === 0 ? (
                  <p className="muted" style={{ fontSize: 14, margin: 0 }}>
                    Nobody has claimed this item yet.
                  </p>
                ) : (
                  <div className="stack">
                    {claims.map((c) => (
                      <div key={c.id} className="panel" style={{ padding: 12 }}>
                        <div className="spread">
                          <strong>{c.name}</strong>
                          <span className={`tag ${c.status === "accepted" ? "tag-found" : "tag-done"}`}>
                            {c.status}
                          </span>
                        </div>
                        <p style={{ margin: "8px 0", fontSize: 14 }}>{c.answer}</p>
                        <div className="row">
                          <form action={decideClaim.bind(null, c.id, "accept")}>
                            <button className="btn btn-ok btn-sm" type="submit">
                              Accept
                            </button>
                          </form>
                          <form action={decideClaim.bind(null, c.id, "reject")}>
                            <button className="btn btn-sm" type="submit">
                              Reject
                            </button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {user && !isOwner && (
            <div className="panel">
              <h2 style={{ fontSize: 15 }}>Report this post</h2>
              <form action={reportItem.bind(null, item.id)} className="row">
                <input
                  className="input"
                  name="reason"
                  placeholder="Spam, fake, or rude?"
                  aria-label="Reason"
                />
                <button className="btn btn-ghost btn-sm" type="submit">
                  Report
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
