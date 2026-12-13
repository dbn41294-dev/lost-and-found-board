import Link from "next/link";
import { when } from "@/lib/util";

export default function ItemCard({ item }) {
  return (
    <Link href={`/items/${item.id}`} className="card">
      <div className="card-img">
        {item.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.photo} alt={item.title} />
        ) : (
          <span>📦</span>
        )}
      </div>
      <div className="card-body">
        <div className="row" style={{ gap: 6 }}>
          <span className={`tag ${item.type === "lost" ? "tag-lost" : "tag-found"}`}>
            {item.type}
          </span>
          {item.status === "resolved" && <span className="tag tag-done">resolved</span>}
        </div>
        <div className="card-title">{item.title}</div>
        <div className="meta">
          <span>📍 {item.place}</span>
        </div>
        <div className="meta">
          <span>{item.category}</span>
          <span>·</span>
          <span>{when(item.event_date || item.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}
