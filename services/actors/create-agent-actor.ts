import type { Actor } from "@/services/actors/types";

export function createAgentActor(userId: string): Actor {
  return {
    userId,
    kind: "agent",
    source: "ui",
  };
}
