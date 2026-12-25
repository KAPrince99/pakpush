import { AppError, toSafeError } from "@/lib/errors";
import {
  agentChatResponseSchema,
  agentChatStreamEventSchema,
  type AgentChatResponse,
  type AgentChatStreamEvent,
} from "@/schemas/agent/agent-chat.schema";

export async function readAgentChatError(
  payload: unknown,
  fallback: string,
  status: number,
) {
  const message =
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    payload.error &&
    typeof payload.error === "object" &&
    "message" in payload.error &&
    typeof payload.error.message === "string"
      ? payload.error.message
      : fallback;
  const code =
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    payload.error &&
    typeof payload.error === "object" &&
    "code" in payload.error &&
    typeof payload.error.code === "string"
      ? payload.error.code
      : "INTERNAL";

  return new AppError(
    message,
    code === "UNAUTHORIZED"
      ? "UNAUTHORIZED"
      : code === "NOT_FOUND"
        ? "NOT_FOUND"
        : code === "VALIDATION"
          ? "VALIDATION"
          : "INTERNAL",
    status,
  );
}

export async function fetchAgentChatData(url: string, init?: RequestInit) {
  try {
    const response = await fetch(url, init);
    const payload: unknown = await response.json();
    if (!response.ok) {
      throw await readAgentChatError(
        payload,
        "The agent could not reply.",
        response.status,
      );
    }
    return payload && typeof payload === "object" && "data" in payload
      ? payload.data
      : payload;
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError(toSafeError(error).message);
  }
}

function isNdjsonResponse(response: Response) {
  const contentType = response.headers?.get?.("content-type") ?? "";
  return contentType.includes("ndjson");
}

async function readNdjsonEvents(
  response: Response,
  onEvent: (event: AgentChatStreamEvent) => void,
) {
  const reader = response.body?.getReader();
  if (!reader) {
    throw new AppError("The agent could not reply.");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let doneEvent: AgentChatResponse | null = null;

  const consumeLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }

    const event = agentChatStreamEventSchema.parse(JSON.parse(trimmed));
    onEvent(event);
    if (event.type === "error") {
      throw new AppError(
        event.error.message,
        event.error.code === "UNAUTHORIZED"
          ? "UNAUTHORIZED"
          : event.error.code === "NOT_FOUND"
            ? "NOT_FOUND"
            : event.error.code === "VALIDATION"
              ? "VALIDATION"
              : "INTERNAL",
      );
    }
    if (event.type === "done") {
      doneEvent = event.data;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      consumeLine(line);
    }
    if (done) {
      consumeLine(buffer);
      break;
    }
  }

  if (!doneEvent) {
    throw new AppError("The agent could not reply.");
  }

  return doneEvent;
}

async function readAgentChatStreamResponse(
  response: Response,
  onEvent: (event: AgentChatStreamEvent) => void,
) {
  if (!response.ok) {
    const payload: unknown = await response.json();
    throw await readAgentChatError(
      payload,
      "The agent could not reply.",
      response.status,
    );
  }

  if (isNdjsonResponse(response)) {
    return agentChatResponseSchema.parse(
      await readNdjsonEvents(response, onEvent),
    );
  }

  const payload: unknown = await response.json();
  return agentChatResponseSchema.parse(
    payload && typeof payload === "object" && "data" in payload
      ? payload.data
      : payload,
  );
}

export async function postAgentChatStream(
  input: { message: string; conversationId: string | null },
  onEvent: (event: AgentChatStreamEvent) => void,
): Promise<AgentChatResponse> {
  try {
    const response = await fetch("/api/v1/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: input.message,
        conversationId: input.conversationId ?? undefined,
      }),
    });

    return await readAgentChatStreamResponse(response, onEvent);
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError(toSafeError(error).message);
  }
}

export async function fetchAgentCaptionSheet(
  conversationId: string,
  toolId: string,
) {
  return fetchAgentChatData(
    `/api/v1/agent/conversations/${conversationId}/caption-sheet?toolId=${encodeURIComponent(toolId)}`,
  );
}

export async function patchAgentCaptionSheetDraft(
  conversationId: string,
  toolId: string,
  draftId: string | null,
) {
  return fetchAgentChatData(
    `/api/v1/agent/conversations/${conversationId}/caption-sheet?toolId=${encodeURIComponent(toolId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId }),
    },
  );
}

export async function postAgentContinueStream(
  conversationId: string,
  onEvent: (event: AgentChatStreamEvent) => void,
): Promise<AgentChatResponse> {
  try {
    const response = await fetch(
      `/api/v1/agent/conversations/${conversationId}/continue`,
      { method: "POST" },
    );

    return await readAgentChatStreamResponse(response, onEvent);
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError(toSafeError(error).message);
  }
}
