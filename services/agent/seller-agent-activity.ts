export const AGENT_ACTIVITY = {
  lookingForCatalog: "Looking for images in the catalog",
  foundCatalog: "Found the catalog images",
  lookingForModel: "Looking for the model",
  foundModel: "Found the model",
  lookingForBackground: "Looking for a background",
  foundBackground: "Found the background",
  creatingOnModel: "Creating the on-model image",
  onModelCreated: "On-model image created",
  lookingForChannels: "Looking for connected channels",
  foundChannels: "Found the channels",
  writingCaption: "Writing caption",
  captionWritten: "Caption written",
  preparingDraft: "Preparing the draft",
  completed: "Completed",
} as const;

function generationStatusFromToolResult(resultJson: string) {
  try {
    const parsed = JSON.parse(resultJson) as {
      ok?: boolean;
      data?: { status?: string };
    };
    return parsed.ok ? parsed.data?.status : undefined;
  } catch {
    return undefined;
  }
}

export function activityLinesOnToolStart(toolName: string): string[] {
  switch (toolName) {
    case "list_catalog_items":
      return [AGENT_ACTIVITY.lookingForCatalog];
    case "list_models_and_backgrounds":
      return [AGENT_ACTIVITY.lookingForModel];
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
  switch (toolName) {
    case "list_catalog_items":
      return [AGENT_ACTIVITY.foundCatalog];
    case "list_models_and_backgrounds":
      return [
        AGENT_ACTIVITY.foundModel,
        AGENT_ACTIVITY.lookingForBackground,
        AGENT_ACTIVITY.foundBackground,
      ];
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
