import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { COLLEGE_DOMAIN, COLLEGE_NAME } from "@/lib/config";
import { logout } from "./actions";
import "./globals.css";

export const metadata = {
  title: "Campus Lost & Found",
  description: "Post a lost or found item and contact the person who has it.",
};

export default async function RootLayout({ children }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="wrap topbar-inner">
            <Link href="/" className="brand">
              <span className="dot" />
              <span>
                Lost &amp; Found
                <small>{COLLEGE_NAME}</small>
              </span>
            </Link>
            <nav className="nav">
              <Link href="/">Browse</Link>
              {user && <Link href="/new">Post item</Link>}
              {user && <Link href="/mine">My posts</Link>}
              {user && <Link href="/chats">Chats</Link>}
              {user?.role === "admin" && <Link href="/admin">Admin</Link>}
              {!user && <Link href="/login">Log in</Link>}
              {!user && (
                <Link href="/signup" className="btn btn-primary btn-sm">
                  Sign up
                </Link>
              )}
              {user && (
                <>
                  <Link href="/profile" className="who" title="Your profile">
                    {user.name}
                  </Link>
                  <form action={logout}>
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Log out
                    </button>
                  </form>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="wrap main">{children}</main>
        <footer className="wrap foot">
          {user
            ? `Signed in as ${user.name} · ${user.email}`
            : `Only @${COLLEGE_DOMAIN} emails can join.`}
        </footer>
      </body>
    </html>
  );
}
