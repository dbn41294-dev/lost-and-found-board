export const DEFAULT_ADMIN_PASSWORD = "admin1234";

/**
 * The app must never run with the example admin password.
 * Call this at server start and before the admin account is created.
 */
export function checkAdminPassword() {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password || password === DEFAULT_ADMIN_PASSWORD) {
    throw new Error(
      "Refusing to start: set ADMIN_PASSWORD in .env.local to your own password. " +
        'The example password "admin1234" is not allowed.'
    );
  }
}
