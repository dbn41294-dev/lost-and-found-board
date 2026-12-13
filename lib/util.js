import { TIME_ZONE } from "./config";

function parse(value) {
  if (!value) return null;
  const text = String(value);
  const iso = text.includes("T") ? text : text.replace(" ", "T") + "Z";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function when(value) {
  const date = parse(value);
  if (!date) return value ? String(value) : "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  });
}

export function whenTime(value) {
  const date = parse(value);
  if (!date) return value ? String(value) : "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}

export function today() {
  // The date input should show the campus date, not the server date.
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date());
}
