export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  try {
    const { ensureRecovered } = await import("./lib/agent/runtime");
    await ensureRecovered();
  } catch (err) {
    console.error("[instrumentation] startup recovery failed:", err);
  }
}
