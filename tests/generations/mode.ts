import { afterEach, describe, expect, it } from "vitest";

import { getGenerationMode } from "@/lib/generations/mode";

const ORIGINAL = {
  GENERATION_MODE: process.env.GENERATION_MODE,
  ALLOW_DUMMY_GENERATION: process.env.ALLOW_DUMMY_GENERATION,
  VERCEL_ENV: process.env.VERCEL_ENV,
  NODE_ENV: process.env.NODE_ENV,
};

function setEnv(values: {
  GENERATION_MODE?: string;
  ALLOW_DUMMY_GENERATION?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
}) {
  for (const key of Object.keys(values) as (keyof typeof values)[]) {
    const value = values[key];
    if (value === undefined) {
      delete process.env[key];
    } else if (key === "NODE_ENV") {
      // NODE_ENV is typed read-only on ProcessEnv; tests still need to override it.
      (process.env as Record<string, string | undefined>).NODE_ENV = value;
    } else {
      process.env[key] = value;
    }
  }
}

afterEach(() => {
  setEnv(ORIGINAL);
});

describe("getGenerationMode", () => {
  it("defaults to dummy outside production", () => {
    setEnv({
      GENERATION_MODE: undefined,
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: "development",
      NODE_ENV: "development",
    });
    expect(getGenerationMode()).toBe("dummy");
  });

  it("returns live when GENERATION_MODE=live", () => {
    setEnv({
      GENERATION_MODE: "live",
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: "development",
      NODE_ENV: "development",
    });
    expect(getGenerationMode()).toBe("live");
  });

  it("forces live in Vercel production even if GENERATION_MODE is dummy", () => {
    setEnv({
      GENERATION_MODE: "dummy",
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    });
    expect(getGenerationMode()).toBe("live");
  });

  it("forces live when NODE_ENV=production without allow flag", () => {
    setEnv({
      GENERATION_MODE: undefined,
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: undefined,
      NODE_ENV: "production",
    });
    expect(getGenerationMode()).toBe("live");
  });

  it("allows dummy in production only with ALLOW_DUMMY_GENERATION=true", () => {
    setEnv({
      GENERATION_MODE: "dummy",
      ALLOW_DUMMY_GENERATION: "true",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    });
    expect(getGenerationMode()).toBe("dummy");
  });
});
