import fs from "node:fs";

// Stop the server before it listens if the example admin password is still set.
// A check here covers `next start` run directly, not only `npm start`.
const isBuild = process.argv.includes("build");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

if (!isBuild) {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password || password === "admin1234") {
    throw new Error(
      "Refusing to start: set ADMIN_PASSWORD to your own password. " +
        'The example password "admin1234" is not allowed.'
    );
  }
  const secret = process.env.SESSION_SECRET || "";
  if (secret.length < 32) {
    throw new Error(
      "Refusing to start: set SESSION_SECRET to a random text of 32 characters or more."
    );
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
      // The app runs behind a proxy, so these hosts must be allowed.
      allowedOrigins: [
        "localhost:3000",
        "*.freebuff.site",
        "*.agent37.app",
        "*.style.dev",
      ],
    },
  },
};

export default nextConfig;
