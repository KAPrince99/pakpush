import { afterEach, describe, expect, it } from "vitest";
import {
  AGENT_PUSH_DUMMY_TIMING,
  agentPushDummyTotalMs,
  agentPushDummyWaitMs,
  isAgentPushDummyEnabled,
} from "@/lib/agent/push-dummy-mode";

const ORIGINAL = {
  AGENT_PUSH_DUMMY: process.env.AGENT_PUSH_DUMMY,
  ALLOW_DUMMY_GENERATION: process.env.ALLOW_DUMMY_GENERATION,
  VERCEL_ENV: process.env.VERCEL_ENV,
  NODE_ENV: process.env.NODE_ENV,
  VITEST: process.env.VITEST,
};

function setEnv(values: {
  AGENT_PUSH_DUMMY?: string;
  ALLOW_DUMMY_GENERATION?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
  VITEST?: string;
}) {
  for (const key of Object.keys(values) as (keyof typeof values)[]) {
    const value = values[key];
    if (value === undefined) {
      delete process.env[key];
    } else if (key === "NODE_ENV") {
      (process.env as Record<string, string | undefined>).NODE_ENV = value;
    } else {
      process.env[key] = value;
    }
  }
}

afterEach(() => {
  setEnv(ORIGINAL);
});

describe("isAgentPushDummyEnabled", () => {
  it("stays off unless AGENT_PUSH_DUMMY=1", () => {
    setEnv({
      AGENT_PUSH_DUMMY: undefined,
      VERCEL_ENV: "development",
      NODE_ENV: "development",
    });
    expect(isAgentPushDummyEnabled()).toBe(false);
  });

  it("turns on for local rehearsal", () => {
    setEnv({
      AGENT_PUSH_DUMMY: "1",
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: "development",
      NODE_ENV: "development",
    });
    expect(isAgentPushDummyEnabled()).toBe(true);
  });

  it("stays off in production unless dummy generation is allowed", () => {
    setEnv({
      AGENT_PUSH_DUMMY: "1",
      ALLOW_DUMMY_GENERATION: undefined,
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    });
    expect(isAgentPushDummyEnabled()).toBe(false);
  });

  it("allows the rehearsal in production only with ALLOW_DUMMY_GENERATION=true", () => {
    setEnv({
      AGENT_PUSH_DUMMY: "1",
      ALLOW_DUMMY_GENERATION: "true",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    });
    expect(isAgentPushDummyEnabled()).toBe(true);
  });
});

describe("agent push dummy timing", () => {
  it("adds up to about 30 seconds", () => {
    expect(agentPushDummyTotalMs()).toBe(29000);
    expect(AGENT_PUSH_DUMMY_TIMING.catalogMs).toBe(3000);
    expect(AGENT_PUSH_DUMMY_TIMING.modelsMs).toBe(3000);
    expect(AGENT_PUSH_DUMMY_TIMING.generationMs).toBe(12000);
  });

  it("skips waits in unit tests", () => {
    setEnv({ VITEST: "true" });
    expect(agentPushDummyWaitMs(3000)).toBe(0);
  });
});
