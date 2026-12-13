import { requireUser } from "@/lib/auth";
import { updateProfile } from "../actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }) {
  const sp = await searchParams;
  const user = await requireUser("/profile");

  return (
    <div className="narrow">
      <h1>Your profile</h1>
      <p className="lead">{user.email}</p>

      {sp.error && <div className="alert">{sp.error}</div>}
      {sp.saved && <div className="alert alert-ok">Profile saved.</div>}

      <form action={updateProfile} className="panel">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input className="input" id="name" name="name" defaultValue={user.name} required />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input className="input" id="phone" name="phone" defaultValue={user.phone || ""} />
          <p className="hint">Shown only in a chat you join.</p>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>
          Account type: {user.role}
        </p>
        <button className="btn btn-primary" type="submit">
          Save
        </button>
      </form>
    </div>
  );
}
