export type ActorKind = "user" | "agent" | "system";

export type ActorSource = "ui" | "api" | "queue" | "webhook";

export type Actor = {
  userId: string;
  kind: ActorKind;
  source: ActorSource;
  scopes?: string[];
};
