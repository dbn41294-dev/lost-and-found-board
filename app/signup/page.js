import Link from "next/link";
import { COLLEGE_DOMAIN, COLLEGE_NAME } from "@/lib/config";
import { signup } from "../actions";

export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }) {
  const sp = await searchParams;

  return (
    <div className="narrow">
      <h1>Join {COLLEGE_NAME}</h1>
      <p className="lead">
        Only emails that end with <strong>@{COLLEGE_DOMAIN}</strong> can make an account.
      </p>

      {sp.error && <div className="alert">{sp.error}</div>}

      <form action={signup} className="panel">
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input className="input" id="name" name="name" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">College email</label>
          <input
            className="input"
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={`you@${COLLEGE_DOMAIN}`}
          />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input className="input" id="phone" name="phone" autoComplete="tel" placeholder="Private" />
          <p className="hint">Shown only in a chat you join.</p>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            className="input"
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
          />
          <p className="hint">At least 6 characters.</p>
        </div>
        <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
          Create account
        </button>
        <p className="hint">
          Have an account? <Link href="/login" style={{ textDecoration: "underline" }}>Log in</Link>
        </p>
      </form>
    </div>
  );
}
