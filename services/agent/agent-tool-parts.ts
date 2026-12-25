import type {
  AgentMessagePart,
  AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import { CHECKING_IMAGE_STATUS_ID } from "@/lib/agent/tool-cards";

export function upsertAgentToolPart(
  parts: AgentMessagePart[],
  part: AgentToolPart,
): AgentMessagePart[] {
  const index = parts.findIndex(
    (entry) => entry.type === "tool" && entry.id === part.id,
  );
  if (index === -1) {
    return [...parts, part];
  }

  return parts.map((entry, entryIndex) =>
    entryIndex === index ? part : entry,
  );
}

export function toolPartsFromMessageParts(parts: AgentMessagePart[]) {
  return parts.filter((part): part is AgentToolPart => part.type === "tool");
}

export function withAssistantTextPart(
  parts: AgentMessagePart[],
  reply: string,
): AgentMessagePart[] {
  return [
    ...parts.filter((part) => part.type === "tool"),
    { type: "text", text: reply },
  ];
}

export function checkingImageStatusPart(
  status: AgentToolPart["status"],
  output?: unknown,
): AgentToolPart {
  return {
    type: "tool",
    id: CHECKING_IMAGE_STATUS_ID,
    name: "get_generation_status",
    status,
    output,
  };
}

export function markCheckingImageStatus(
  parts: AgentMessagePart[],
  status: AgentToolPart["status"],
  output?: unknown,
): AgentMessagePart[] {
  const existing = parts.find(
    (part) =>
      part.type === "tool" && part.name === "get_generation_status",
  );
  if (!existing || existing.type !== "tool") {
    return parts;
  }

  return upsertAgentToolPart(parts, {
    ...existing,
    status,
    output: output ?? existing.output,
  });
}
