const DEFAULT_ADMIN_PASSWORD = "admin1234";

/**
 * The app must never run with the example admin password.
 * Call this at server start and before the admin account is created.
 */
export function checkAdminPassword() {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password || password === DEFAULT_ADMIN_PASSWORD) {
    throw new Error(
      "Refusing to start: set ADMIN_PASSWORD to your own password. " +
        'The example password "admin1234" is not allowed.'
    );
  }
}

/**
 * A known or short session secret lets anyone forge a login cookie.
 */
export function checkSessionSecret() {
  const secret = process.env.SESSION_SECRET || "";
  if (secret.length < 32 || secret === "change-this-secret") {
    throw new Error(
      "Refusing to start: set SESSION_SECRET to a random text of 32 characters or more."
    );
  }
}

export function checkEnv() {
  checkAdminPassword();
  checkSessionSecret();
}
