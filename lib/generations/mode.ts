export type GenerationMode = "dummy" | "live";

function isProductionRuntime() {
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  );
}

function isDummyExplicitlyAllowed() {
  return process.env.ALLOW_DUMMY_GENERATION === "true";
}

/**
 * Generation pipeline mode.
 * - Non-production: defaults to dummy unless GENERATION_MODE=live
 * - Production: always live unless ALLOW_DUMMY_GENERATION=true
 */
export function getGenerationMode(): GenerationMode {
  const requested =
    process.env.GENERATION_MODE === "live" ? "live" : ("dummy" as const);

  if (requested === "live") {
    return "live";
  }

  if (isProductionRuntime() && !isDummyExplicitlyAllowed()) {
    return "live";
  }

  return "dummy";
}
