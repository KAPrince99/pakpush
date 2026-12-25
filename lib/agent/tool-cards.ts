const AGENT_FIND_TOOL_NAMES = [
  "find_catalog_items",
  "find_model",
  "find_background",
] as const;

type AgentFindToolName = (typeof AGENT_FIND_TOOL_NAMES)[number];

/** Only read back from chats saved before the find tools. Never written now. */
const LEGACY_AGENT_TOOL_NAMES = [
  "list_catalog_items",
  "list_models_and_backgrounds",
] as const;

export const AGENT_TOOL_NAMES = [
  ...AGENT_FIND_TOOL_NAMES,
  ...LEGACY_AGENT_TOOL_NAMES,
  "list_channels",
  "start_on_model_generation",
  "get_generation_status",
  "generate_caption",
  "prepare_post_draft",
] as const;

export type AgentToolName = (typeof AGENT_TOOL_NAMES)[number];

export const AGENT_TOOL_LABELS: Record<AgentToolName, string> = {
  find_catalog_items: "Looking through catalog",
  find_model: "Looking through models",
  find_background: "Looking through backgrounds",
  list_catalog_items: "Looking through catalog",
  list_models_and_backgrounds: "Looking through models and backgrounds",
  list_channels: "Checking connected channels",
  start_on_model_generation: "On-model image generation started",
  get_generation_status: "On-model image generation started",
  generate_caption: "Writing caption",
  prepare_post_draft: "Preparing draft",
};

export const CHECKING_IMAGE_STATUS_ID = "checking-image-status";

export function isAgentToolName(value: string): value is AgentToolName {
  return (AGENT_TOOL_NAMES as readonly string[]).includes(value);
}

export function isAgentFindToolName(
  value: string,
): value is AgentFindToolName {
  return (AGENT_FIND_TOOL_NAMES as readonly string[]).includes(value);
}

const ON_MODEL_JOB_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jobIdFromValue(value: unknown) {
  const record = asRecord(value);
  const jobId = record?.jobId;
  return typeof jobId === "string" && ON_MODEL_JOB_ID.test(jobId) ? jobId : null;
}

export function agentOnModelJobId(
  card: {
    name: string;
    input?: unknown;
    output?: unknown;
  },
  cards: Array<{
    name: string;
    input?: unknown;
    output?: unknown;
  }> = [],
) {
  const fromCard = jobIdFromValue(card.output) ?? jobIdFromValue(card.input);
  if (fromCard) {
    return fromCard;
  }

  for (const entry of cards) {
    if (
      entry.name !== "start_on_model_generation" &&
      entry.name !== "get_generation_status"
    ) {
      continue;
    }
    const jobId = jobIdFromValue(entry.output) ?? jobIdFromValue(entry.input);
    if (jobId) {
      return jobId;
    }
  }

  return null;
}

export function agentToolLabel(name: string) {
  return isAgentToolName(name) ? AGENT_TOOL_LABELS[name] : name;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function namesFromList(value: unknown, key: string) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry) => {
      const record = asRecord(entry);
      const name = record?.[key];
      return typeof name === "string" ? name : null;
    })
    .filter((name): name is string => Boolean(name));
}

function findNamed(
  value: unknown,
  id: string | null,
  nameKey: string,
) {
  if (!id || !Array.isArray(value)) {
    return null;
  }
  for (const entry of value) {
    const record = asRecord(entry);
    if (record?.id === id && typeof record[nameKey] === "string") {
      return record[nameKey];
    }
  }
  return null;
}

const LOOKED_THROUGH_LABELS: Record<AgentFindToolName, string> = {
  find_catalog_items: "Looked through catalog",
  find_model: "Looked through models",
  find_background: "Looked through backgrounds",
};

function searchedName(value: unknown) {
  return typeof value === "string"
    ? value.trim().replace(/^(?:an?|the|my)\s+/i, "")
    : "";
}

/** The name a find tool really matched. Null for a listing or no single match. */
export function agentFoundName(output: unknown) {
  const result = asRecord(output);
  const name = asRecord(result?.match)?.name;
  return result?.outcome === "found" && typeof name === "string" ? name : null;
}

function finishedFindLabel(name: AgentFindToolName, output: unknown) {
  const foundName = agentFoundName(output);
  if (foundName) {
    return `${foundName} selected`;
  }

  const result = asRecord(output);
  const query = searchedName(result?.query);
  if (query && result?.outcome === "ambiguous") {
    return `More than one match for ${query}`;
  }
  if (query && result?.outcome === "not_found") {
    return `No match for ${query}`;
  }
  return LOOKED_THROUGH_LABELS[name];
}

export type AgentUpdateContext = {
  catalogItems?: unknown;
  models?: unknown;
  backgrounds?: unknown;
  startInput?: unknown;
};

export function agentUpdateLabel(
  input: {
    name: string;
    status: "running" | "ok" | "error";
    input?: unknown;
    output?: unknown;
  },
  context: AgentUpdateContext = {},
) {
  if (input.status === "running") {
    const name = isAgentFindToolName(input.name)
      ? searchedName(asRecord(input.input)?.name)
      : "";
    return name ? `Looking for ${name}` : agentToolLabel(input.name);
  }

  if (
    input.status === "error" &&
    input.name !== "start_on_model_generation" &&
    input.name !== "get_generation_status"
  ) {
    return "Failed";
  }

  if (isAgentFindToolName(input.name)) {
    return finishedFindLabel(input.name, input.output);
  }

  const output = asRecord(input.output);
  const startInput = asRecord(context.startInput) ?? asRecord(input.input);

  switch (input.name) {
    case "list_catalog_items": {
      const selectedIds = [startInput?.topItemId, startInput?.bottomItemId]
        .filter((id): id is string => typeof id === "string");
      const selectedNames = selectedIds
        .map((id) => findNamed(output?.items ?? context.catalogItems, id, "name"))
        .filter((name): name is string => Boolean(name));
      return selectedNames.length > 0
        ? `${selectedNames.join(", ")} selected`
        : "Looked through catalog";
    }
    case "list_models_and_backgrounds": {
      const modelId =
        typeof startInput?.modelId === "string" ? startInput.modelId : null;
      const modelName = findNamed(
        output?.models ?? context.models,
        modelId,
        "name",
      );
      return modelName
        ? `${modelName} selected`
        : "Looked through models and backgrounds";
    }
    case "list_channels": {
      const names = namesFromList(output?.channels, "name");
      return names.length > 0 ? "Channels connected" : "No connected channels";
    }
    case "start_on_model_generation":
    case "get_generation_status":
      return input.status === "error"
        ? "On-model image failed"
        : "On-model image generated";
    case "generate_caption":
      return "Caption written";
    case "prepare_post_draft":
      return "Draft ready";
    default:
      return agentToolLabel(input.name);
  }
}

/** Background chosen in a chat saved before `find_background`. */
export function legacyBackgroundLabel(
  output: unknown,
  context: AgentUpdateContext = {},
) {
  const backgroundId = asRecord(context.startInput)?.backgroundId;
  const backgroundName = findNamed(
    asRecord(output)?.backgrounds ?? context.backgrounds,
    typeof backgroundId === "string" ? backgroundId : null,
    "label",
  );
  return backgroundName ? `${backgroundName} selected` : null;
}

export function summarizeAgentToolCard(input: {
  name: string;
  input?: unknown;
  output?: unknown;
}) {
  const output = asRecord(input.output);
  const toolInput = asRecord(input.input);

  switch (input.name) {
    case "find_catalog_items":
    case "find_model":
    case "find_background":
      return namesFromList(output?.options, "name").join(", ") || null;
    case "list_catalog_items": {
      const names = namesFromList(output?.items, "name");
      return names.length > 0 ? names.join(", ") : "No catalog items";
    }
    case "list_models_and_backgrounds": {
      const models = namesFromList(output?.models, "name");
      const backgrounds = namesFromList(output?.backgrounds, "label");
      return [...models, ...backgrounds].join(", ") || "No models or backgrounds";
    }
    case "list_channels": {
      const names = namesFromList(output?.channels, "name");
      return names.length > 0 ? names.join(", ") : "No connected channels";
    }
    case "start_on_model_generation": {
      const modelId =
        typeof toolInput?.modelId === "string" ? toolInput.modelId : null;
      const status = typeof output?.status === "string" ? output.status : null;
      return [modelId, status].filter(Boolean).join(" · ") || "On-model job started";
    }
    case "get_generation_status": {
      if (typeof output?.error === "string" && output.error.trim()) {
        return output.error;
      }
      const status = typeof output?.status === "string" ? output.status : null;
      return status ? `Image ${status}` : "Checking the on-model image";
    }
    case "generate_caption": {
      return typeof output?.caption === "string"
        ? output.caption
        : "Caption written";
    }
    case "prepare_post_draft": {
      return "Draft waiting for approval";
    }
    default:
      return null;
  }
}
