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
  runDummySellerAgentContinueMock,
  isAgentPushDummyEnabledMock,
} = vi.hoisted(() => ({
  getOnModelGenerationForActorMock: vi.fn(),
  readPrepareContentDraftForActorMock: vi.fn(),
  runSellerAgentForActorMock: vi.fn(),
  runDummySellerAgentContinueMock: vi.fn(),
  isAgentPushDummyEnabledMock: vi.fn(),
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

vi.mock("@/services/agent/dummy-seller-agent.service", () => ({
  runDummySellerAgentContinue: runDummySellerAgentContinueMock,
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
    selectedChannelIds: ["ch_instagram"],
    editSeparately: false,
    channels: {
      ch_instagram: {
        imageUrls: [
          "https://placehold.co/1024x1280/f5f0e8/333333.jpeg?text=On-Model+dummy",
        ],
        caption: "Dummy rehearsal look. Review this draft before posting.",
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

describe("continue dummy agent chat", () => {
  beforeEach(() => {
    tables.reset();
    getOnModelGenerationForActorMock.mockReset();
    readPrepareContentDraftForActorMock.mockReset();
    runSellerAgentForActorMock.mockReset();
    runDummySellerAgentContinueMock.mockReset();
    isAgentPushDummyEnabledMock.mockReset();
    isAgentPushDummyEnabledMock.mockReturnValue(true);
  });

  it("finishes a completed dummy job without Claude", async () => {
    const actor = createAgentActor("user-1");
    const conversation = await createAgentConversationForActor(actor, "Linen look");
    const draft = sampleDraft();
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: JOB_ID,
      status: "completed",
      stage: "saving",
      output_url: "/dummy/front.jpeg",
      output_back_url: null,
      error: null,
      error_code: null,
      output_choice: "front",
      model_source: "preset",
      model_ref: "amani",
      model_image_url: "/models/Amani.png",
      top_front_url: "/dummy/front.jpeg",
      top_back_url: null,
      bottom_front_url: null,
      bottom_back_url: null,
      project_id: null,
    });
    readPrepareContentDraftForActorMock.mockResolvedValue(draft);
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_ID);
    await appendAgentConversationMessageForActor(actor, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
        },
        { type: "text", text: "The on-model image is being created." },
      ],
    });
    runDummySellerAgentContinueMock.mockImplementation(
      async (
        _actor: unknown,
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
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-generate-caption",
          name: "generate_caption",
          status: "running",
        });
        await hooks?.onActivity?.("Writing caption");
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-generate-caption",
          name: "generate_caption",
          status: "ok",
        });
        await hooks?.onActivity?.("Caption written");
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-prepare-draft",
          name: "prepare_post_draft",
          status: "running",
        });
        await hooks?.onActivity?.("Preparing the draft");
        await hooks?.onTool?.({
          type: "tool",
          id: "dummy-prepare-draft",
          name: "prepare_post_draft",
          status: "ok",
        });
        return {
          reply: "Draft is ready for your approval.",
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
        if (event.type === "tool") {
          events.push(`${event.name}:${event.status}`);
        }
      },
    );

    expect(runSellerAgentForActorMock).not.toHaveBeenCalled();
    expect(runDummySellerAgentContinueMock).toHaveBeenCalled();
    expect(result.draftId).toBe(draft.id);
    expect(events).toEqual([
      "get_generation_status:ok",
      "On-model image created",
      "generate_caption:running",
      "Writing caption",
      "generate_caption:ok",
      "Caption written",
      "prepare_post_draft:running",
      "Preparing the draft",
      "prepare_post_draft:ok",
      "Completed",
    ]);

    const detail = await getAgentConversationForActor(actor, conversation.id);
    expect(detail.messages[0]?.parts).toEqual([
      expect.objectContaining({
        name: "get_generation_status",
        status: "ok",
      }),
      expect.objectContaining({ type: "text" }),
    ]);
    expect(detail.messages[1]?.parts).toEqual([
      expect.objectContaining({
        name: "generate_caption",
        status: "ok",
      }),
      expect.objectContaining({
        name: "prepare_post_draft",
        status: "ok",
      }),
      expect.objectContaining({
        type: "text",
        text: "Draft is ready for your approval.",
      }),
    ]);
  });
});
