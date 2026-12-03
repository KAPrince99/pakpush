export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { registerPostHogLogShutdown } = await import("./lib/posthog-logs");
  registerPostHogLogShutdown();
}
