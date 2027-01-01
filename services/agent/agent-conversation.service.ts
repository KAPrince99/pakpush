import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";
import type {
  AgentConversationDetail,
  AgentConversationMessage,
  AgentConversationSummary,
} from "@/schemas/agent/agent-conversation.schema";
import {
  agentMessagePartSchema,
  type AgentChatHistoryMessage,
  type AgentMessagePart,
  type AgentToolPart,
} from "@/schemas/agent/agent-chat.schema";
import { agentOnModelJobId } from "@/lib/agent/tool-cards";
import { markCheckingImageStatus } from "@/services/agent/agent-tool-parts";
import type { Actor } from "@/services/actors";
import { readPrepareContentDraftForActor } from "@/services/buffer";
import { getOnModelGenerationForActor } from "@/services/on-model-generations/on-model-generation-read.service";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import { AGENT_ACTIVITY } from "@/services/agent/seller-agent-activity";

export const AGENT_CONVERSATION_HISTORY_LIMIT = 40;
const HISTORY_LIMIT = AGENT_CONVERSATION_HISTORY_LIMIT;
const TITLE_MAX = 60;

type ConversationRow = {
  id: string;
  user_id: string;
  title: string;
  active_job_id: string | null;
  draft_id: string | null;
  activity_text: string | null;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  parts: unknown;
  created_at: string;
};

const CONVERSATION_COLUMNS =
  "id, user_id, title, active_job_id, draft_id, activity_text, created_at, updated_at";
const MESSAGE_COLUMNS =
  "id, conversation_id, user_id, role, content, parts, created_at";

export function titleFromAgentMessage(message: string) {
  const trimmed = message.trim().replace(/\s+/g, " ");
  if (trimmed.length <= TITLE_MAX) {
    return trimmed;
  }
  return `${trimmed.slice(0, TITLE_MAX - 3)}...`;
}

function toSummary(row: ConversationRow): AgentConversationSummary {
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at,
  };
}

function toMessageParts(value: unknown): AgentMessagePart[] {
  const parsed = agentMessagePartSchema.array().safeParse(value ?? []);
  return parsed.success ? parsed.data : [];
}

function toMessage(row: MessageRow): AgentConversationMessage {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
    parts: toMessageParts(row.parts),
  };
}

function checkingStatusFromJob(
  jobStatus: NonNullable<AgentConversationDetail["jobStatus"]>,
): AgentToolPart["status"] {
  if (jobStatus === "completed") {
    return "ok";
  }
  if (jobStatus === "failed") {
    return "error";
  }
  return "running";
}

const MISSING_LOOK_ERROR = "This look is no longer available.";

function isMissingLook(error: unknown) {
  return error instanceof AppError && error.code === "NOT_FOUND";
}

async function hydrateCheckingLooksForActor(
  actor: Actor,
  messages: AgentConversationMessage[],
  activeJobId: string | null,
  activeJobStatus: AgentConversationDetail["jobStatus"],
): Promise<AgentConversationMessage[]> {
  const statuses = new Map<
    string,
    NonNullable<AgentConversationDetail["jobStatus"]>
  >();
  const goneJobIds = new Set<string>();
  if (activeJobId && activeJobStatus) {
    statuses.set(activeJobId, activeJobStatus);
  }

  const missingJobIds = new Set<string>();
  for (const message of messages) {
    const tools = message.parts.filter(
      (part): part is AgentToolPart => part.type === "tool",
    );
    for (const card of tools) {
      if (card.name !== "get_generation_status") {
        continue;
      }
      const jobId = agentOnModelJobId(card, tools);
      if (jobId && !statuses.has(jobId)) {
        missingJobIds.add(jobId);
      }
    }
  }

  await Promise.all(
    [...missingJobIds].map(async (jobId) => {
      try {
        const generation = await getOnModelGenerationForActor(actor, jobId);
        statuses.set(jobId, toOnModelGenerationView(generation).status);
      } catch (error) {
        if (isMissingLook(error)) {
          statuses.set(jobId, "failed");
          goneJobIds.add(jobId);
        }
        // Keep the saved checking row when that look cannot be loaded.
      }
    }),
  );

  return messages.map((message) => {
    const tools = message.parts.filter(
      (part): part is AgentToolPart => part.type === "tool",
    );
    return {
      ...message,
      parts: message.parts.map((part) => {
        if (part.type !== "tool" || part.name !== "get_generation_status") {
          return part;
        }
        const jobId = agentOnModelJobId(part, tools);
        const jobStatus = jobId ? statuses.get(jobId) : undefined;
        if (!jobStatus) {
          return part;
        }
        const output =
          part.output &&
          typeof part.output === "object" &&
          !Array.isArray(part.output)
            ? {
                ...(part.output as Record<string, unknown>),
                jobId,
                status: jobStatus,
                ...(jobId && goneJobIds.has(jobId)
                  ? { error: MISSING_LOOK_ERROR }
                  : {}),
              }
            : {
                jobId,
                status: jobStatus,
                ...(jobId && goneJobIds.has(jobId)
                  ? { error: MISSING_LOOK_ERROR }
                  : {}),
              };
        return {
          ...part,
          status: checkingStatusFromJob(jobStatus),
          output,
        };
      }),
    };
  });
}

async function requireOwnedConversation(actor: Actor, conversationId: string) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_conversations")
    .select(CONVERSATION_COLUMNS)
    .eq("id", conversationId)
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "agentConversation.require");
    throw new AppError("Unable to load that chat.", "INTERNAL", 500);
  }

  if (!data) {
    throw AppError.notFound("That chat is no longer available.");
  }

  return data as ConversationRow;
}

export async function getAgentConversationJobContextForActor(
  actor: Actor,
  conversationId: string,
): Promise<{
  id: string;
  activeJobId: string | null;
  messages: AgentConversationMessage[];
}> {
  const conversation = await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: true });

  if (error) {
    logServerError(error, "agentConversation.jobContext");
    throw new AppError("Unable to load that chat.", "INTERNAL", 500);
  }

  return {
    id: conversation.id,
    activeJobId: conversation.active_job_id,
    messages: ((data ?? []) as MessageRow[]).map(toMessage),
  };
}

export async function deleteAgentConversationForActor(
  actor: Actor,
  conversationId: string,
): Promise<{ id: string }> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("agent_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (error) {
    logServerError(error, "agentConversation.delete");
    throw new AppError("Unable to delete that chat.", "INTERNAL", 500);
  }

  return { id: conversationId };
}

export async function listAgentConversationsForActor(
  actor: Actor,
): Promise<AgentConversationSummary[]> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_conversations")
    .select(CONVERSATION_COLUMNS)
    .eq("user_id", actor.userId)
    .order("updated_at", { ascending: false });

  if (error) {
    logServerError(error, "agentConversation.list");
    throw new AppError("Unable to load chats.", "INTERNAL", 500);
  }

  return ((data ?? []) as ConversationRow[]).map(toSummary);
}

export async function createAgentConversationForActor(
  actor: Actor,
  title = "New chat",
): Promise<ConversationRow> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_conversations")
    .insert({
      user_id: actor.userId,
      title,
    })
    .select(CONVERSATION_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "agentConversation.create");
    throw new AppError("Unable to start that chat.", "INTERNAL", 500);
  }

  return data as ConversationRow;
}

export async function listAgentConversationHistoryForActor(
  actor: Actor,
  conversationId: string,
): Promise<AgentChatHistoryMessage[]> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: true });

  if (error) {
    logServerError(error, "agentConversation.history");
    throw new AppError("Unable to load that chat.", "INTERNAL", 500);
  }

  const messages = ((data ?? []) as MessageRow[]).map((row) => ({
    role: row.role,
    content: row.content,
  }));

  return messages.slice(-HISTORY_LIMIT);
}

export async function appendAgentConversationMessageForActor(
  actor: Actor,
  conversationId: string,
  message: AgentChatHistoryMessage & { parts?: AgentMessagePart[] },
): Promise<AgentConversationMessage> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .insert({
      conversation_id: conversationId,
      user_id: actor.userId,
      role: message.role,
      content: message.content,
      parts: (message.parts ?? []) as unknown as Json,
    })
    .select(MESSAGE_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "agentConversation.append");
    throw new AppError("Unable to save that message.", "INTERNAL", 500);
  }

  const now = new Date().toISOString();
  const { error: touchError } = await supabase
    .from("agent_conversations")
    .update({ updated_at: now })
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (touchError) {
    logServerError(touchError, "agentConversation.touch");
    throw new AppError("Unable to save that message.", "INTERNAL", 500);
  }

  return toMessage(data as MessageRow);
}

export async function updateAgentConversationDraftForActor(
  actor: Actor,
  conversationId: string,
  draftId: string,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("agent_conversations")
    .update({
      draft_id: draftId,
      activity_text: AGENT_ACTIVITY.completed,
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (error) {
    logServerError(error, "agentConversation.draft");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }
}

export async function updateAgentConversationJobForActor(
  actor: Actor,
  conversationId: string,
  jobId: string,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("agent_conversations")
    .update({
      active_job_id: jobId,
      activity_text: AGENT_ACTIVITY.creatingOnModel,
    })
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (error) {
    logServerError(error, "agentConversation.job");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }
}

export async function completeCheckingImageStatusForActor(
  actor: Actor,
  conversationId: string,
  output?: unknown,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .eq("role", "assistant")
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "agentConversation.completeChecking");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }

  const rows = (data ?? []) as MessageRow[];
  for (const row of rows) {
    const parts = toMessageParts(row.parts);
    const nextParts = markCheckingImageStatus(parts, "ok", output);
    if (nextParts === parts) {
      continue;
    }

    const { error: updateError } = await supabase
      .from("agent_messages")
      .update({ parts: nextParts as unknown as Json })
      .eq("id", row.id)
      .eq("user_id", actor.userId);

    if (updateError) {
      logServerError(updateError, "agentConversation.completeChecking");
      throw new AppError("Unable to save that chat.", "INTERNAL", 500);
    }
    return;
  }
}

export async function setAgentCaptionToolDraftIdForActor(
  actor: Actor,
  conversationId: string,
  toolId: string,
  draftId: string | null,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .eq("role", "assistant")
    .order("created_at", { ascending: true });

  if (error) {
    logServerError(error, "agentConversation.captionDraft");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }

  for (const row of (data ?? []) as MessageRow[]) {
    const parts = toMessageParts(row.parts);
    const index = parts.findIndex(
      (part) =>
        part.type === "tool" &&
        part.id === toolId &&
        part.name === "generate_caption" &&
        part.status === "ok",
    );
    if (index < 0) {
      continue;
    }

    const tool = parts[index] as AgentToolPart;
    const output =
      tool.output && typeof tool.output === "object" && !Array.isArray(tool.output)
        ? { ...(tool.output as Record<string, unknown>) }
        : {};
    if (draftId) {
      output.draftId = draftId;
    } else {
      delete output.draftId;
    }

    const nextParts = parts.map((part, partIndex) =>
      partIndex === index ? { ...tool, output } : part,
    );
    const { error: updateError } = await supabase
      .from("agent_messages")
      .update({ parts: nextParts as unknown as Json })
      .eq("id", row.id)
      .eq("user_id", actor.userId);

    if (updateError) {
      logServerError(updateError, "agentConversation.captionDraft");
      throw new AppError("Unable to save that chat.", "INTERNAL", 500);
    }
    return;
  }

  throw AppError.notFound("That caption is no longer available.");
}

export async function updateAgentConversationActivityForActor(
  actor: Actor,
  conversationId: string,
  activityText: string | null,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("agent_conversations")
    .update({
      activity_text: activityText,
    })
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (error) {
    logServerError(error, "agentConversation.activity");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }
}

export async function updateAgentConversationTitleForActor(
  actor: Actor,
  conversationId: string,
  title: string,
): Promise<void> {
  await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("agent_conversations")
    .update({
      title,
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId)
    .eq("user_id", actor.userId);

  if (error) {
    logServerError(error, "agentConversation.title");
    throw new AppError("Unable to save that chat.", "INTERNAL", 500);
  }
}

export async function getAgentConversationForActor(
  actor: Actor,
  conversationId: string,
): Promise<AgentConversationDetail> {
  const conversation = await requireOwnedConversation(actor, conversationId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("agent_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: true });

  if (error) {
    logServerError(error, "agentConversation.get");
    throw new AppError("Unable to load that chat.", "INTERNAL", 500);
  }

  let draft = null;
  if (conversation.draft_id) {
    try {
      draft = await readPrepareContentDraftForActor(
        actor,
        conversation.draft_id,
      );
    } catch {
      draft = null;
    }
  }

  let jobStatus: AgentConversationDetail["jobStatus"] = null;
  let jobError: string | null = null;
  let activityText = conversation.activity_text;

  if (conversation.active_job_id) {
    try {
      const generation = await getOnModelGenerationForActor(
        actor,
        conversation.active_job_id,
      );
      const view = toOnModelGenerationView(generation);
      jobStatus = view.status;
      jobError = view.error;

      if (view.status === "pending" || view.status === "processing") {
        activityText = AGENT_ACTIVITY.creatingOnModel;
      } else if (
        view.status === "completed" &&
        (activityText === AGENT_ACTIVITY.creatingOnModel || !activityText)
      ) {
        activityText = AGENT_ACTIVITY.onModelCreated;
      } else if (view.status === "failed") {
        activityText = null;
      }

      if (activityText !== conversation.activity_text) {
        await updateAgentConversationActivityForActor(
          actor,
          conversation.id,
          activityText,
        );
      }
    } catch {
      jobStatus = null;
      jobError = null;
    }
  }

  if (draft) {
    activityText = AGENT_ACTIVITY.completed;
    if (activityText !== conversation.activity_text) {
      await updateAgentConversationActivityForActor(
        actor,
        conversation.id,
        activityText,
      );
    }
  }

  const detail = {
    id: conversation.id,
    title: conversation.title,
    jobId: conversation.active_job_id,
    jobStatus,
    jobError,
    draftId: conversation.draft_id,
    activityText,
    messages: await hydrateCheckingLooksForActor(
      actor,
      ((data ?? []) as MessageRow[]).map(toMessage),
      conversation.active_job_id,
      jobStatus,
    ),
    draft,
  };
  return detail;
}

export async function getOrCreateAgentConversationForActor(
  actor: Actor,
  conversationId: string | undefined,
  firstMessage: string,
): Promise<ConversationRow> {
  if (conversationId) {
    return requireOwnedConversation(actor, conversationId);
  }

  return createAgentConversationForActor(
    actor,
    titleFromAgentMessage(firstMessage),
  );
}
