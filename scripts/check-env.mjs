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
    "\nRefusing to start: set ADMIN_PASSWORD in .env.local to your own password.\n" +
      'The example password "admin1234" is not allowed.\n'
  );
  process.exit(1);
}
