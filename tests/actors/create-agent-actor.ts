import { describe, expect, it } from "vitest";
import { createAgentActor } from "@/services/actors/create-agent-actor";

describe("createAgentActor", () => {
  it("builds an agent actor for the signed-in seller", () => {
    expect(createAgentActor("user-1")).toEqual({
      userId: "user-1",
      kind: "agent",
      source: "ui",
    });
  });
});
