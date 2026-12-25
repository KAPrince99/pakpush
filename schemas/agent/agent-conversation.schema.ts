import { z } from "zod";
import { agentMessagePartSchema } from "@/schemas/agent/agent-chat.schema";
import { prepareContentDraftSchema } from "@/schemas/buffer/prepare-content-draft.schema";

export const agentConversationIdSchema = z.string().uuid();

export const agentConversationSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  updatedAt: z.string(),
});

export const agentConversationMessageSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  createdAt: z.string(),
  parts: z.array(agentMessagePartSchema).default([]),
});

export const agentConversationDetailSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  jobId: z.string().uuid().nullable(),
  jobStatus: z.enum(["pending", "processing", "completed", "failed"]).nullable(),
  jobError: z.string().nullable(),
  draftId: z.string().uuid().nullable(),
  activityText: z.string().nullable(),
  messages: z.array(agentConversationMessageSchema),
  draft: prepareContentDraftSchema.nullable(),
});

export const agentConversationListSchema = z.array(
  agentConversationSummarySchema,
);

export type AgentConversationSummary = z.infer<
  typeof agentConversationSummarySchema
>;
export type AgentConversationMessage = z.infer<
  typeof agentConversationMessageSchema
>;
export type AgentConversationDetail = z.infer<
  typeof agentConversationDetailSchema
>;
