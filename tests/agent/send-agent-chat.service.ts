import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const tables = vi.hoisted(() => {
  const conversations: Record<string, unknown>[] = [];
  const messages: Record<string, unknown>[] = [];
  let nextId = 1;

  function reset() {
    conversations.length = 0;
    messages.length = 0;
    nextId = 1;
  }

  function matches(
    row: Record<string, unknown>,
    filters: { column: string; value: unknown }[],
  ) {
    return filters.every((filter) => row[filter.column] === filter.value);
  }

  function createAdminSupabaseClient() {
    return {
      from(table: "agent_conversations" | "agent_messages") {
        const filters: { column: string; value: unknown }[] = [];
        let orderColumn: string | null = null;
        let ascending = true;
        let insertPayload: Record<string, unknown> | null = null;
        let updatePayload: Record<string, unknown> | null = null;
        const rows = table === "agent_conversations" ? conversations : messages;

        const builder = {
          select() {
            return builder;
          },
          insert(payload: Record<string, unknown>) {
            insertPayload = payload;
            return builder;
          },
          update(payload: Record<string, unknown>) {
            updatePayload = payload;
            return builder;
          },
          eq(column: string, value: unknown) {
            filters.push({ column, value });
            return builder;
          },
          order(column: string, options?: { ascending?: boolean }) {
            orderColumn = column;
            ascending = options?.ascending ?? true;
            return builder;
          },
          maybeSingle() {
            const row = rows.find((entry) => matches(entry, filters)) ?? null;
            return Promise.resolve({ data: row, error: null });
          },
          single() {
            if (insertPayload) {
              const row = {
                id: `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`,
                created_at: "2026-12-23T12:00:00.000Z",
                updated_at: "2026-12-23T12:00:00.000Z",
                active_job_id: null,
                draft_id: null,
                activity_text: null,
                title: "New chat",
                ...insertPayload,
              };
              nextId += 1;
              rows.push(row);
              return Promise.resolve({ data: row, error: null });
            }

            const row = rows.find((entry) => matches(entry, filters)) ?? null;
            return Promise.resolve({ data: row, error: null });
          },
          then(
            resolve: (value: { data: unknown; error: null }) => unknown,
            reject?: (reason: unknown) => unknown,
          ) {
            try {
              if (updatePayload) {
                for (const row of rows) {
                  if (matches(row, filters)) {
                    Object.assign(row, updatePayload);
                  }
                }
                return Promise.resolve(resolve({ data: null, error: null }));
              }

              const data = rows
                .filter((entry) => matches(entry, filters))
                .sort((left, right) => {
                  if (!orderColumn) {
                    return 0;
                  }
                  const a = String(left[orderColumn] ?? "");
                  const b = String(right[orderColumn] ?? "");
                  return ascending ? a.localeCompare(b) : b.localeCompare(a);
                });
              return Promise.resolve(resolve({ data, error: null }));
            } catch (error) {
              return reject ? Promise.resolve(reject(error)) : Promise.reject(error);
            }
          },
        };

        return builder;
      },
    };
  }

  return { conversations, messages, reset, createAdminSupabaseClient };
});

const {
  runSellerAgentForActorMock,
  runDummySellerAgentSendMock,
  isAgentPushDummyEnabledMock,
} = vi.hoisted(() => ({
  runSellerAgentForActorMock: vi.fn(),
  runDummySellerAgentSendMock: vi.fn(),
  isAgentPushDummyEnabledMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

vi.mock("@/services/buffer", () => ({
  readPrepareContentDraftForActor: vi.fn(),
}));

const getOnModelGenerationForActorMock = vi.hoisted(() => vi.fn());

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

vi.mock("@/services/agent/run-seller-agent.service", () => ({
  runSellerAgentForActor: runSellerAgentForActorMock,
}));

vi.mock("@/services/agent/dummy-seller-agent.service", () => ({
  runDummySellerAgentSend: runDummySellerAgentSendMock,
}));

vi.mock("@/lib/agent/push-dummy-mode", () => ({
  isAgentPushDummyEnabled: isAgentPushDummyEnabledMock,
}));

import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  appendAgentConversationMessageForActor,
  createAgentConversationForActor,
  getAgentConversationForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";
import { sendAgentChatForActor } from "@/services/agent/send-agent-chat.service";

describe("send agent chat service", () => {
  beforeEach(() => {
    tables.reset();
    runSellerAgentForActorMock.mockReset();
    runDummySellerAgentSendMock.mockReset();
    isAgentPushDummyEnabledMock.mockReset();
    isAgentPushDummyEnabledMock.mockReturnValue(false);
    getOnModelGenerationForActorMock.mockReset();
  });

  it("uses Claude when the dummy flag is off", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockResolvedValue({
      reply: "I can dress Amani in that shirt.",
      draftId: null,
      draft: null,
    });

    const result = await sendAgentChatForActor(actor, {
      message: "Dress Amani in the linen shirt",
    });

    expect(runDummySellerAgentSendMock).not.toHaveBeenCalled();
    expect(runSellerAgentForActorMock).toHaveBeenCalled();
    expect(result.reply).toBe("I can dress Amani in that shirt.");
  });

  it("uses the dummy runner when the rehearsal flag is on", async () => {
    const actor = createAgentActor("user-1");
    isAgentPushDummyEnabledMock.mockReturnValue(true);
    runDummySellerAgentSendMock.mockImplementation(
      async (
        _actor: unknown,
        hooks?: {
          onActivity?: (text: string) => Promise<void>;
          onJob?: (jobId: string) => Promise<void>;
          onTool?: (part: {
            type: "tool";
            id: string;
            name: "find_catalog_items" | "get_generation_status";
            status: "running" | "ok";
          }) => Promise<void>;
        },
      ) => {
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-find-catalog",
          name: "find_catalog_items",
          status: "running",
        });
        await hooks?.onActivity?.("Looking for linen shirt");
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-find-catalog",
          name: "find_catalog_items",
          status: "ok",
        });
        await hooks?.onJob?.("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
        await hooks?.onTool?.({
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
        });
        return {
          reply: "The on-model image is being created.",
          draftId: null,
          draft: null,
        };
      },
    );

    const events: string[] = [];
    const result = await sendAgentChatForActor(
      actor,
      { message: "Dress Amani in the linen shirt" },
      (event) => {
        if (event.type === "status") {
          events.push(event.text);
        }
        if (event.type === "job") {
          events.push(event.jobId);
        }
        if (event.type === "tool") {
          events.push(`${event.name}:${event.status}`);
        }
      },
    );

    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
    expect(runDummySellerAgentSendMock).toHaveBeenCalled();
    expect(events).toEqual([
      "find_catalog_items:running",
      "Looking for linen shirt",
      "find_catalog_items:ok",
      "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "Creating the on-model image",
      "get_generation_status:running",
    ]);
    expect(result.reply).toBe("The on-model image is being created.");
    expect(result.draftId).toBeNull();

    const detail = await getAgentConversationForActor(
      actor,
      result.conversationId,
    );
    expect(detail.messages[1]?.parts).toEqual([
      expect.objectContaining({
        type: "tool",
        name: "find_catalog_items",
        status: "ok",
      }),
      expect.objectContaining({
        type: "tool",
        name: "get_generation_status",
        status: "running",
      }),
      expect.objectContaining({
        type: "text",
        text: "The on-model image is being created.",
      }),
    ]);
  });

  it("saves the short wait reply when live generation starts", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockImplementation(
      async (
        _actor: unknown,
        _input: unknown,
        hooks?: {
          onJob?: (jobId: string) => Promise<void>;
          onTool?: (part: {
            type: "tool";
            id: string;
            name: "start_on_model_generation" | "get_generation_status";
            status: "ok" | "running";
          }) => Promise<void>;
        },
      ) => {
        await hooks?.onTool?.({
          type: "tool",
          id: "start-on-model",
          name: "start_on_model_generation",
          status: "ok",
        });
        await hooks?.onJob?.("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
        await hooks?.onTool?.({
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
        });
        return {
          reply:
            "Your on-model image is being created. It's still processing, and the chat will keep checking on it.",
          draftId: null,
          draft: null,
        };
      },
    );

    const result = await sendAgentChatForActor(actor, {
      message: "Dress Amani in the Red Flower Shirt on the Ivory background",
    });

    expect(result.reply).toBe("The on-model image is being created.");

    const detail = await getAgentConversationForActor(
      actor,
      result.conversationId,
    );
    expect(detail.messages[1]?.content).toBe(
      "The on-model image is being created.",
    );
    expect(detail.messages[1]?.parts).toEqual([
      expect.objectContaining({
        type: "tool",
        name: "start_on_model_generation",
        status: "ok",
      }),
      expect.objectContaining({
        type: "tool",
        name: "get_generation_status",
        status: "running",
      }),
      expect.objectContaining({
        type: "text",
        text: "The on-model image is being created.",
      }),
    ]);
  });

  it("keeps a longer catalog question when no job starts", async () => {
    const actor = createAgentActor("user-1");
    const question =
      "Which item should I dress the model in? Tops: Red Flower Shirt, Puffy green Jacket.";
    runSellerAgentForActorMock.mockResolvedValue({
      reply: question,
      draftId: null,
      draft: null,
    });

    const result = await sendAgentChatForActor(actor, {
      message: "Dress this product on a model",
    });

    expect(result.reply).toBe(question);
  });

  it("keeps a later reply when the chat already has a job", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockImplementationOnce(
      async (
        _actor: unknown,
        _input: unknown,
        hooks?: { onJob?: (jobId: string) => Promise<void> },
      ) => {
        await hooks?.onJob?.("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
        return {
          reply: "The on-model image is being created.",
          draftId: null,
          draft: null,
        };
      },
    );

    const first = await sendAgentChatForActor(actor, {
      message: "Dress Amani in the Red Flower Shirt on the Ivory background",
    });

    runSellerAgentForActorMock.mockResolvedValueOnce({
      reply: "Ivory is already selected. Do you want a different background?",
      draftId: null,
      draft: null,
    });

    const second = await sendAgentChatForActor(actor, {
      message: "Can I change the background?",
      conversationId: first.conversationId,
    });

    expect(second.reply).toBe(
      "Ivory is already selected. Do you want a different background?",
    );
  });

  it("saves the short approval reply when send creates a draft", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockResolvedValue({
      reply:
        "Caption: Brighten your day with this charming maroon floral shirt!",
      draftId: "11111111-1111-4111-8111-111111111111",
      draft: null,
    });

    const result = await sendAgentChatForActor(actor, {
      message: "Prepare a post draft",
    });

    expect(result.reply).toBe("Draft is ready for your approval.");
  });

  it("saves Caption written when generate_caption succeeds, even if Claude writes more", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockImplementation(
      async (
        _actor: unknown,
        _input: unknown,
        hooks?: {
          onTool?: (part: {
            type: "tool";
            id: string;
            name: "generate_caption" | "prepare_post_draft";
            status: "ok";
            output?: unknown;
          }) => Promise<void>;
        },
      ) => {
        await hooks?.onTool?.({
          type: "tool",
          id: "generate-caption",
          name: "generate_caption",
          status: "ok",
          output: {
            jobId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            caption: "A red Nike jacket with sea blue jeans.",
            imageUrl: "https://cdn.example.com/live-look.jpg",
          },
        });
        return {
          reply:
            "Here is a caption you can post. I also prepared a draft for Instagram.",
          draftId: "11111111-1111-4111-8111-111111111111",
          draft: null,
        };
      },
    );

    const result = await sendAgentChatForActor(actor, {
      message: "Create a caption",
    });

    expect(result.reply).toBe("Caption written");
    expect(result.draftId).toBeNull();
    expect(result.draft).toBeNull();

    const detail = await getAgentConversationForActor(
      actor,
      result.conversationId,
    );
    expect(detail.draftId).toBeNull();
    expect(detail.messages[1]?.content).toBe("Caption written");
  });

  it("keeps the failure text when caption writing fails", async () => {
    const actor = createAgentActor("user-1");
    runSellerAgentForActorMock.mockImplementation(
      async (
        _actor: unknown,
        _input: unknown,
        hooks?: {
          onTool?: (part: {
            type: "tool";
            id: string;
            name: "generate_caption";
            status: "error";
            output?: unknown;
          }) => Promise<void>;
        },
      ) => {
        await hooks?.onTool?.({
          type: "tool",
          id: "generate-caption",
          name: "generate_caption",
          status: "error",
          output: { error: "The finished look is not ready for a caption yet." },
        });
        return {
          reply: "The finished look is not ready for a caption yet.",
          draftId: null,
          draft: null,
        };
      },
    );

    const result = await sendAgentChatForActor(actor, {
      message: "Create a caption",
    });

    expect(result.reply).toBe(
      "The finished look is not ready for a caption yet.",
    );
  });

  it("passes rebuilt Claude history on a later send", async () => {
    const actor = createAgentActor("user-1");
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const conversation = await createAgentConversationForActor(
      actor,
      "Diego look",
    );
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: jobId,
      status: "completed",
      output_url: "https://cdn.example.com/diego-look.jpg",
      output_back_url: null,
      error: null,
      error_code: null,
      stage: "saving",
      output_choice: "front",
      model_source: "preset",
      model_ref: "diego",
      model_image_url: "/models/Diego.png",
      top_front_url: null,
      top_back_url: null,
      bottom_front_url: null,
      bottom_back_url: null,
      project_id: "project-1",
    });
    await appendAgentConversationMessageForActor(actor, conversation.id, {
      role: "user",
      content: "Dress Diego in the sea blue jeans and red nike jacket",
    });
    await appendAgentConversationMessageForActor(actor, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "start-on-model",
          name: "start_on_model_generation",
          status: "ok",
          output: { jobId, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "ok",
          output: { jobId, status: "completed" },
        },
      ],
    });
    await updateAgentConversationJobForActor(actor, conversation.id, jobId);
    runSellerAgentForActorMock.mockResolvedValue({
      reply: "Caption written",
      draftId: null,
      draft: null,
    });

    await sendAgentChatForActor(actor, {
      conversationId: conversation.id,
      message: "Create a caption",
    });

    expect(runSellerAgentForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        message: "Create a caption",
        history: [
          {
            role: "user",
            content: "Dress Diego in the sea blue jeans and red nike jacket",
          },
          {
            role: "assistant",
            content: `The look has finished. Job ID: ${jobId}.`,
          },
        ],
      }),
      expect.anything(),
      expect.anything(),
    );

    const detail = await getAgentConversationForActor(actor, conversation.id);
    expect(detail.messages[1]?.content).toBe(
      "The on-model image is being created.",
    );
  });
});
