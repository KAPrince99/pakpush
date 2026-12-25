import { z } from "zod";
import { AGENT_TOOL_NAMES } from "@/lib/agent/tool-cards";
import { prepareContentDraftSchema } from "@/schemas/buffer/prepare-content-draft.schema";

export const agentToolNameSchema = z.enum(AGENT_TOOL_NAMES);

export const agentToolStatusSchema = z.enum(["running", "ok", "error"]);

export const agentToolPartSchema = z.object({
  type: z.literal("tool"),
  id: z.string().min(1),
  name: agentToolNameSchema,
  status: agentToolStatusSchema,
  input: z.unknown().optional(),
  output: z.unknown().optional(),
});

export const agentTextPartSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
});

export const agentMessagePartSchema = z.discriminatedUnion("type", [
  agentToolPartSchema,
  agentTextPartSchema,
]);

export const agentChatHistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(8000),
});

export const agentChatInputSchema = z.object({
  message: z.string().trim().min(1, "Write a message.").max(4000),
  conversationId: z.string().uuid().optional(),
  history: z.array(agentChatHistoryMessageSchema).max(40).optional(),
});

export const agentChatRunResultSchema = z.object({
  reply: z.string(),
  draftId: z.string().uuid().nullable(),
  draft: prepareContentDraftSchema.nullable(),
});

export const agentChatResponseSchema = agentChatRunResultSchema.extend({
  conversationId: z.string().uuid(),
  title: z.string(),
});

export const agentChatStreamEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("meta"),
    conversationId: z.string().uuid(),
    title: z.string(),
  }),
  z.object({
    type: z.literal("status"),
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal("job"),
    jobId: z.string().uuid(),
  }),
  agentToolPartSchema.extend({
    type: z.literal("tool"),
  }),
  z.object({
    type: z.literal("done"),
    data: agentChatResponseSchema,
  }),
  z.object({
    type: z.literal("error"),
    error: z.object({
      message: z.string(),
      code: z.string(),
    }),
  }),
]);

export type AgentToolPart = z.infer<typeof agentToolPartSchema>;
export type AgentTextPart = z.infer<typeof agentTextPartSchema>;
export type AgentMessagePart = z.infer<typeof agentMessagePartSchema>;
export type AgentChatHistoryMessage = z.infer<
  typeof agentChatHistoryMessageSchema
>;
export type AgentChatInput = z.infer<typeof agentChatInputSchema>;
export type AgentChatRunResult = z.infer<typeof agentChatRunResultSchema>;
export type AgentChatResponse = z.infer<typeof agentChatResponseSchema>;
export type AgentChatStreamEvent = z.infer<typeof agentChatStreamEventSchema>;
