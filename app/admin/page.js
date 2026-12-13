import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { when, whenTime } from "@/lib/util";
import { closeReport, deleteItem, toggleHidden } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/");

  const stats = await one(
    `SELECT (SELECT COUNT(*) FROM items) AS items,
            (SELECT COUNT(*) FROM items WHERE status = 'open') AS open_items,
            (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
            (SELECT COUNT(*) FROM claims) AS claims,
            (SELECT COUNT(*) FROM reports WHERE resolved = 0) AS open_reports`
  );

  const reports = await query(
    `SELECT r.*, i.title, i.hidden, u.name AS reporter
     FROM reports r JOIN items i ON i.id = r.item_id JOIN users u ON u.id = r.user_id
     ORDER BY r.resolved ASC, r.created_at DESC`
  );

  const items = await query(
    `SELECT i.*, u.name AS owner_name FROM items i JOIN users u ON u.id = i.user_id
     ORDER BY i.created_at DESC, i.id DESC LIMIT 100`
  );

  const users = await query(
    `SELECT u.*, (SELECT COUNT(*) FROM items WHERE user_id = u.id) AS posts
     FROM users u ORDER BY u.role = 'admin' DESC, u.created_at DESC`
  );

  return (
    <>
      <h1>Admin</h1>
      <p className="lead">
        {stats.open_reports} open report(s) · {stats.items} posts · {stats.students} students ·{" "}
        {stats.claims} claims · {stats.open_items} still open
      </p>

      <div className="panel">
        <h2>Reports</h2>
        {reports.length === 0 ? (
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            No reports. Good.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Reported by</th>
                <th>Reason</th>
                <th>State</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id} style={{ opacity: r.resolved ? 0.55 : 1 }}>
                  <td>
                    <Link href={`/items/${r.item_id}`}>
                      <strong>{r.title}</strong>
                    </Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {whenTime(r.created_at)}
                    </div>
                  </td>
                  <td>{r.reporter}</td>
                  <td>{r.reason}</td>
                  <td>{r.resolved ? "closed" : "open"}</td>
                  <td>
                    <div className="row">
                      <form action={toggleHidden.bind(null, r.item_id)}>
                        <button className="btn btn-sm" type="submit">
                          {r.hidden ? "Unhide" : "Hide"}
                        </button>
                      </form>
                      <form action={deleteItem.bind(null, r.item_id)}>
                        <button className="btn btn-danger btn-sm" type="submit">
                          Delete
                        </button>
                      </form>
                      {!r.resolved && (
                        <form action={closeReport.bind(null, r.id)}>
                          <button className="btn btn-ghost btn-sm" type="submit">
                            Close
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel">
        <h2>All posts</h2>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Owner</th>
                <th>Date</th>
                <th>State</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <Link href={`/items/${i.id}`}>{i.title}</Link>
                  </td>
                  <td>
                    <span className={`tag ${i.type === "lost" ? "tag-lost" : "tag-found"}`}>
                      {i.type}
                    </span>
                  </td>
                  <td>{i.owner_name}</td>
                  <td>{when(i.created_at)}</td>
                  <td>
                    {i.status}
                    {i.hidden ? " · hidden" : ""}
                  </td>
                  <td>
                    <div className="row">
                      <form action={toggleHidden.bind(null, i.id)}>
                        <button className="btn btn-sm" type="submit">
                          {i.hidden ? "Unhide" : "Hide"}
                        </button>
                      </form>
                      <form action={deleteItem.bind(null, i.id)}>
                        <button className="btn btn-danger btn-sm" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Users</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Posts</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td className="muted">{u.email}</td>
                <td>{u.role}</td>
                <td>{u.posts}</td>
                <td>{when(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
