// Runs before `npm run dev` and `npm run start`.
// The app must not run with the example admin password.
import fs from "node:fs";

function load(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

load(".env.local");
load(".env");

const password = process.env.ADMIN_PASSWORD || "";
if (!password || password === "admin1234") {
  console.error(
    "\nRefusing to start: set ADMIN_PASSWORD to your own password.\n" +
      'The example password "admin1234" is not allowed.\n'
  );
  process.exit(1);
}

// A build does not sign cookies, so only check the secret before dev and start.
const building = process.env.npm_lifecycle_event === "prebuild";
if (!building && (process.env.SESSION_SECRET || "").length < 32) {
  console.error(
    "\nRefusing to start: set SESSION_SECRET to a random text of 32 characters or more.\n"
  );
  process.exit(1);
}
