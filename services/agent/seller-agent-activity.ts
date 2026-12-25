import { agentUpdateLabel, isAgentFindToolName } from "@/lib/agent/tool-cards";

export const AGENT_ACTIVITY = {
  creatingOnModel: "Creating the on-model image",
  onModelCreated: "On-model image created",
  lookingForChannels: "Looking for connected channels",
  foundChannels: "Found the channels",
  writingCaption: "Writing caption",
  captionWritten: "Caption written",
  preparingDraft: "Preparing the draft",
  completed: "Completed",
} as const;

function dataFromToolResult(resultJson: string): unknown {
  try {
    const parsed = JSON.parse(resultJson) as { ok?: boolean; data?: unknown };
    return parsed.ok ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function generationStatusFromToolResult(resultJson: string) {
  const data = dataFromToolResult(resultJson) as
    | { status?: string }
    | null
    | undefined;
  return data?.status;
}

export function activityLinesOnToolStart(
  toolName: string,
  input?: unknown,
): string[] {
  if (isAgentFindToolName(toolName)) {
    return [agentUpdateLabel({ name: toolName, status: "running", input })];
  }

  switch (toolName) {
    case "list_channels":
      return [AGENT_ACTIVITY.lookingForChannels];
    case "start_on_model_generation":
    case "get_generation_status":
      return [AGENT_ACTIVITY.creatingOnModel];
    case "generate_caption":
      return [AGENT_ACTIVITY.writingCaption];
    case "prepare_post_draft":
      return [AGENT_ACTIVITY.preparingDraft];
    default:
      return [];
  }
}

export function activityLinesOnToolEnd(
  toolName: string,
  resultJson: string,
): string[] {
  if (isAgentFindToolName(toolName)) {
    return [
      agentUpdateLabel({
        name: toolName,
        status: "ok",
        output: dataFromToolResult(resultJson),
      }),
    ];
  }

  switch (toolName) {
    case "list_channels":
      return [AGENT_ACTIVITY.foundChannels];
    case "start_on_model_generation":
      return [AGENT_ACTIVITY.creatingOnModel];
    case "get_generation_status": {
      const status = generationStatusFromToolResult(resultJson);
      if (status === "completed") {
        return [AGENT_ACTIVITY.onModelCreated];
      }
      if (status === "pending" || status === "processing") {
        return [AGENT_ACTIVITY.creatingOnModel];
      }
      return [];
    }
    case "generate_caption":
      return [AGENT_ACTIVITY.captionWritten];
    case "prepare_post_draft":
      return [AGENT_ACTIVITY.completed];
    default:
      return [];
  }
}
