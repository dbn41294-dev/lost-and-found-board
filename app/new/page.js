import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/config";
import { today } from "@/lib/util";
import { createItem } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewItemPage({ searchParams }) {
  const sp = await searchParams;
  await requireUser("/new");

  return (
    <div className="narrow" style={{ maxWidth: 640 }}>
      <h1>Post an item</h1>
      <p className="lead">Give clear details. A photo helps a lot.</p>

      {sp.error && <div className="alert">{sp.error}</div>}

      <form action={createItem} className="panel">
        <div className="field">
          <label>What is this post?</label>
          <div className="row">
            <label className="chip" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="radio" name="type" value="lost" defaultChecked /> I lost it
            </label>
            <label className="chip" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="radio" name="type" value="found" /> I found it
            </label>
          </div>
        </div>

        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            className="input"
            id="title"
            name="title"
            required
            minLength={3}
            placeholder="Black wallet with a red zip"
          />
        </div>

        <div className="field">
          <label htmlFor="category">Category</label>
          <select className="select" id="category" name="category" defaultValue="Other">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="place">Where did it happen?</label>
          <input
            className="input"
            id="place"
            name="place"
            required
            placeholder="Library, 2nd floor"
          />
        </div>

        <div className="field">
          <label htmlFor="event_date">Date</label>
          <input className="input" id="event_date" name="event_date" type="date" defaultValue={today()} />
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea
            className="textarea"
            id="description"
            name="description"
            placeholder="Colour, marks, what was inside, and any detail that helps."
          />
        </div>

        <div className="field">
          <label htmlFor="photo">Photo (optional, max 5 MB)</label>
          <input className="input" id="photo" name="photo" type="file" accept="image/*" />
          <p className="hint">JPG, PNG or WebP.</p>
        </div>

        <div className="row">
          <button className="btn btn-primary" type="submit">
            Publish post
          </button>
          <Link href="/" className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
