import type { Actor } from "@/services/actors/types";

export function createUiActor(userId: string): Actor {
  return {
    userId,
    kind: "user",
    source: "ui",
  };
}
