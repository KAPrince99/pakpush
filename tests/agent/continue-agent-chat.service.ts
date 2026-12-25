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
  getOnModelGenerationForActorMock,
  readPrepareContentDraftForActorMock,
  runSellerAgentForActorMock,
} = vi.hoisted(() => ({
  getOnModelGenerationForActorMock: vi.fn(),
  readPrepareContentDraftForActorMock: vi.fn(),
  runSellerAgentForActorMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

vi.mock("@/services/buffer", () => ({
  readPrepareContentDraftForActor: readPrepareContentDraftForActorMock,
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

vi.mock("@/services/agent/run-seller-agent.service", () => ({
  runSellerAgentForActor: runSellerAgentForActorMock,
}));

vi.mock("@/lib/agent/push-dummy-mode", () => ({
  isAgentPushDummyEnabled: () => false,
}));

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import { createUiActor } from "@/services/actors/create-ui-actor";
import {
  appendAgentConversationMessageForActor,
  createAgentConversationForActor,
  getAgentConversationForActor,
  updateAgentConversationDraftForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";
import { continueAgentChatForActor } from "@/services/agent/continue-agent-chat.service";

const JOB_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const DRAFT_ID = "11111111-1111-4111-8111-111111111111";

function sampleDraft() {
  return {
    id: DRAFT_ID,
    userId: "22222222-2222-4222-8222-222222222222",
    status: "draft" as const,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    selectedChannelIds: ["ch-ig"],
    editSeparately: false,
    channels: {
      "ch-ig": {
        imageUrls: ["https://cdn.example.com/live-look.jpg"],
        caption: "Linen look",
        format: "post" as const,
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now" as const,
        scheduledAt: "",
      },
    },
    productId: null,
  };
}

function generation(status: "processing" | "completed" | "failed") {
  return {
    id: JOB_ID,
    status,
    stage: status === "completed" ? "done" : "generating",
    output_url: status === "completed" ? "https://cdn.example.com/live-look.jpg" : null,
    output_back_url: null,
    error: status === "failed" ? "The model photo could not be used." : null,
    error_code: status === "failed" ? "MODEL_UNUSABLE" : null,
    output_choice: "front",
    model_source: "preset",
    model_ref: "amani",
    model_image_url: "/models/Amani.png",
    top_front_url: "https://cdn.example.com/shirt.jpg",
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    project_id: "project-1",
  };
}

describe("continue agent chat service", () => {
  beforeEach(() => {
    tables.reset();
    getOnModelGenerationForActorMock.mockReset();
    readPrepareContentDraftForActorMock.mockReset();
    runSellerAgentForActorMock.mockReset();
  });

  it("does not let another seller continue a chat", async () => {
    const owner = createAgentActor("user-1");
    const other = createAgentActor("user-2");
    const conversation = await createAgentConversationForActor(owner, "Linen look");

    await expect(
      continueAgentChatForActor(other, conversation.id),
    ).rejects.toBeInstanceOf(AppError);
    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
  });

  it("rejects continue from a UI actor", async () => {
    const actor = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");

    await expect(
      continueAgentChatForActor(actor, conversation.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("does not continue a failed on-model job", async () => {
    const actor = createAgentActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");
    getOnModelGenerationForActorMock.mockResolvedValue(generation("failed"));
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_ID);

    await expect(
      continueAgentChatForActor(actor, conversation.id),
    ).rejects.toMatchObject({
      message: "The model photo could not be used.",
    });
    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
  });

  it("does not continue while the on-model image is still creating", async () => {
    const actor = createAgentActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");
    getOnModelGenerationForActorMock.mockResolvedValue(generation("processing"));
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_ID);

    await expect(
      continueAgentChatForActor(actor, conversation.id),
    ).rejects.toMatchObject({
      message: "The on-model image is still being created.",
    });
    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
  });

  it("returns the saved draft without running the agent again", async () => {
    const actor = createAgentActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");
    const draft = sampleDraft();
    getOnModelGenerationForActorMock.mockResolvedValue(generation("completed"));
    readPrepareContentDraftForActorMock.mockResolvedValue(draft);
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_ID);
    await updateAgentConversationDraftForActor(actor, conversation.id, draft.id);

    const result = await continueAgentChatForActor(actor, conversation.id);

    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({
        conversationId: conversation.id,
        reply: "Draft is ready for your approval.",
        draftId: draft.id,
        draft,
      }),
    );
  });

  it("writes a caption and saves the draft without a fake user message", async () => {
    const actor = createAgentActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");
    const draft = sampleDraft();
    getOnModelGenerationForActorMock.mockResolvedValue(generation("completed"));
    readPrepareContentDraftForActorMock.mockResolvedValue(draft);
    await appendAgentConversationMessageForActor(actor, conversation.id, {
      role: "user",
      content: "Dress Amani in the linen shirt",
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
          output: { jobId: JOB_ID, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
          output: { jobId: JOB_ID, status: "processing" },
        },
      ],
    });
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_ID);
    runSellerAgentForActorMock.mockImplementation(
      async (
        _actor: unknown,
        input: { message: string },
        hooks?: {
          onActivity?: (text: string) => Promise<void>;
          onTool?: (part: {
            type: "tool";
            id: string;
            name: "generate_caption" | "prepare_post_draft";
            status: "running" | "ok";
          }) => Promise<void>;
        },
      ) => {
        expect(input.message).toContain(JOB_ID);
        expect(input.message).toContain("write the caption they asked for");
        expect(input.message).toContain("Do not prepare a draft");
        expect(input).toEqual(
          expect.objectContaining({
            history: [
              {
                role: "user",
                content: "Dress Amani in the linen shirt",
              },
              {
                role: "assistant",
                content: `The look has finished. Job ID: ${JOB_ID}.`,
              },
            ],
          }),
        );
        await hooks?.onTool?.({
          type: "tool",
          id: "generate-caption",
          name: "generate_caption",
          status: "running",
        });
        await hooks?.onActivity?.("Writing caption");
        await hooks?.onTool?.({
          type: "tool",
          id: "generate-caption",
          name: "generate_caption",
          status: "ok",
        });
        await hooks?.onActivity?.("Caption written");
        await hooks?.onTool?.({
          type: "tool",
          id: "prepare-draft",
          name: "prepare_post_draft",
          status: "running",
        });
        await hooks?.onActivity?.("Preparing the draft");
        await hooks?.onTool?.({
          type: "tool",
          id: "prepare-draft",
          name: "prepare_post_draft",
          status: "ok",
        });
        return {
          reply:
            "Your post draft is ready. Caption: Brighten your day with this charming maroon floral shirt! Channels: Instagram and Twitter. Timing: now.",
          draftId: draft.id,
          draft,
        };
      },
    );

    const events: string[] = [];
    const result = await continueAgentChatForActor(
      actor,
      conversation.id,
      (event) => {
        if (event.type === "status") {
          events.push(event.text);
        }
      },
    );

    expect(result.draftId).toBeNull();
    expect(result.reply).toBe("Caption written");
    expect(events).toEqual([
      "On-model image created",
      "Writing caption",
      "Caption written",
      "Preparing the draft",
    ]);

    const detail = await getAgentConversationForActor(actor, conversation.id);
    expect(detail.draftId).toBeNull();
    expect(detail.messages.at(-1)?.content).toBe("Caption written");
    expect(detail.messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "assistant",
    ]);
    expect(detail.messages.map((message) => message.content)).toEqual([
      "Dress Amani in the linen shirt",
      "The on-model image is being created.",
      "Caption written",
    ]);
    expect(detail.messages[2]?.parts).toEqual([
      expect.objectContaining({
        type: "tool",
        name: "generate_caption",
        status: "ok",
      }),
      expect.objectContaining({
        type: "tool",
        name: "prepare_post_draft",
        status: "ok",
      }),
      expect.objectContaining({
        type: "text",
        text: "Caption written",
      }),
    ]);
  });
});
