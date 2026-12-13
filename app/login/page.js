import Link from "next/link";
import { login } from "../actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const next = String(sp.next || "/");

  return (
    <div className="narrow">
      <h1>Log in</h1>
      <p className="lead">Use your college email to see your chats and posts.</p>

      {sp.error && <div className="alert">{sp.error}</div>}

      <form action={login} className="panel">
        <input type="hidden" name="next" value={next} />
        <div className="field">
          <label htmlFor="email">College email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            className="input"
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>
        <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
          Log in
        </button>
        <p className="hint">
          No account yet? <Link href="/signup" style={{ textDecoration: "underline" }}>Sign up</Link>
        </p>
      </form>
    </div>
  );
}
