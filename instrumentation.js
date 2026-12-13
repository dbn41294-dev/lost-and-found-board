// Runs one time when the server starts (dev and production).
export async function register() {
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { checkAdminPassword } = await import("./lib/env-check");
  checkAdminPassword();
}
