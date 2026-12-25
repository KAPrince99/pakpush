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
                created_at: `2026-12-23T12:00:${String(nextId).padStart(2, "0")}.000Z`,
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

const getOnModelGenerationForActorMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

vi.mock("@/services/buffer", () => ({
  readPrepareContentDraftForActor: vi.fn(),
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  appendAgentConversationMessageForActor,
  createAgentConversationForActor,
  getAgentConversationForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";
import { buildClaudeHistoryForActor } from "@/services/agent/claude-history.service";

const JOB_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const JOB_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const LOOK_A = "https://cdn.example.com/diego-look.jpg";
const LOOK_B = "https://cdn.example.com/ren-look.jpg";
const CAPTION_A = "A red Nike jacket with sea blue jeans.";
const CAPTION_B = "Camo pants with a red Nike jacket.";

function generation(
  jobId: string,
  status: "processing" | "completed" | "failed",
  outputUrl: string | null,
) {
  return {
    id: jobId,
    status,
    stage: status === "completed" ? "done" : "generating",
    output_url: outputUrl,
    output_back_url: null,
    error: status === "failed" ? "The model photo could not be used." : null,
    error_code: null,
    output_choice: "front",
    model_source: "preset",
    model_ref: "diego",
    model_image_url: "/models/Diego.png",
    top_front_url: null,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    project_id: "project-1",
  };
}

async function seedLookTurn(
  actor: ReturnType<typeof createAgentActor>,
  conversationId: string,
  jobId: string,
) {
  await appendAgentConversationMessageForActor(actor, conversationId, {
    role: "user",
    content: "Dress Diego in the sea blue jeans and red nike jacket",
  });
  await appendAgentConversationMessageForActor(actor, conversationId, {
    role: "assistant",
    content: "The on-model image is being created.",
    parts: [
      {
        type: "tool",
        id: `start-${jobId}`,
        name: "start_on_model_generation",
        status: "ok",
        output: { jobId, status: "processing" },
      },
      {
        type: "tool",
        id: `status-${jobId}`,
        name: "get_generation_status",
        status: "ok",
        output: { jobId, status: "completed" },
      },
    ],
  });
}

async function seedCaptionTurn(
  actor: ReturnType<typeof createAgentActor>,
  conversationId: string,
  input: { jobId: string; caption: string; imageUrl: string; toolId: string },
) {
  await appendAgentConversationMessageForActor(actor, conversationId, {
    role: "user",
    content: "Create a caption",
  });
  await appendAgentConversationMessageForActor(actor, conversationId, {
    role: "assistant",
    content: "Caption written",
    parts: [
      {
        type: "tool",
        id: input.toolId,
        name: "generate_caption",
        status: "ok",
        output: {
          jobId: input.jobId,
          caption: input.caption,
          imageUrl: input.imageUrl,
        },
      },
    ],
  });
}

describe("claude history service", () => {
  const actor = createAgentActor("user-1");

  beforeEach(() => {
    tables.reset();
    getOnModelGenerationForActorMock.mockReset();
  });

  it("keeps the wait sentence while a look is still processing", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "processing", null),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);

    await expect(
      buildClaudeHistoryForActor(actor, conversation.id),
    ).resolves.toEqual([
      {
        role: "user",
        content: "Dress Diego in the sea blue jeans and red nike jacket",
      },
      {
        role: "assistant",
        content: "The on-model image is being created.",
      },
    ]);
  });

  it("tells Claude a completed look has finished, using that turn's job ID", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", LOOK_A),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_A);

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[1]?.content).toBe(`The look has finished. Job ID: ${JOB_A}.`);
    expect(history[1]?.content).not.toContain(
      "The on-model image is being created.",
    );

    const detail = await getAgentConversationForActor(actor, conversation.id);
    expect(detail.messages[1]?.content).toBe(
      "The on-model image is being created.",
    );
  });

  it("rebuilds a look as finished after its job status changes from processing to completed", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "processing", null),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);

    await expect(
      buildClaudeHistoryForActor(actor, conversation.id),
    ).resolves.toEqual(
      expect.arrayContaining([
        {
          role: "assistant",
          content: "The on-model image is being created.",
        },
      ]),
    );

    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", LOOK_A),
    );

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[1]?.content).toBe(`The look has finished. Job ID: ${JOB_A}.`);
  });

  it("includes the stored caption, job ID, and post-sheet photo after a caption turn", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", LOOK_A),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_A,
      caption: CAPTION_A,
      imageUrl: LOOK_A,
      toolId: "generate-caption-a",
    });

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[3]?.content).toContain("Caption written.");
    expect(history[3]?.content).toContain(CAPTION_A);
    expect(history[3]?.content).toContain(JOB_A);
    expect(history[3]?.content).toContain(
      "The photo is available in the post sheet.",
    );
  });

  it("keeps each look's own job ID when two looks are generated in the same chat", async () => {
    const conversation = await createAgentConversationForActor(actor, "Two looks");
    getOnModelGenerationForActorMock.mockImplementation(
      async (_actor: unknown, jobId: string) => {
        if (jobId === JOB_A) {
          return generation(JOB_A, "completed", LOOK_A);
        }
        if (jobId === JOB_B) {
          return generation(JOB_B, "completed", LOOK_B);
        }
        throw AppError.notFound("Generation not found.");
      },
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedLookTurn(actor, conversation.id, JOB_B);
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_B);

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[1]?.content).toBe(`The look has finished. Job ID: ${JOB_A}.`);
    expect(history[3]?.content).toBe(`The look has finished. Job ID: ${JOB_B}.`);
  });

  it("keeps Caption A on Look A after a later Look B", async () => {
    const conversation = await createAgentConversationForActor(actor, "Caption then look");
    getOnModelGenerationForActorMock.mockImplementation(
      async (_actor: unknown, jobId: string) => {
        if (jobId === JOB_A) {
          return generation(JOB_A, "completed", LOOK_A);
        }
        if (jobId === JOB_B) {
          return generation(JOB_B, "completed", LOOK_B);
        }
        throw AppError.notFound("Generation not found.");
      },
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_A,
      caption: CAPTION_A,
      imageUrl: LOOK_A,
      toolId: "generate-caption-a",
    });
    await seedLookTurn(actor, conversation.id, JOB_B);
    await updateAgentConversationJobForActor(actor, conversation.id, JOB_B);

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[3]?.content).toContain(CAPTION_A);
    expect(history[3]?.content).toContain(JOB_A);
    expect(history[3]?.content).not.toContain(JOB_B);
    expect(history[5]?.content).toBe(`The look has finished. Job ID: ${JOB_B}.`);
  });

  it("keeps each caption on its own photo when two captions belong to different looks", async () => {
    const conversation = await createAgentConversationForActor(actor, "Two captions");
    getOnModelGenerationForActorMock.mockImplementation(
      async (_actor: unknown, jobId: string) => {
        if (jobId === JOB_A) {
          return generation(JOB_A, "completed", LOOK_A);
        }
        if (jobId === JOB_B) {
          return generation(JOB_B, "completed", LOOK_B);
        }
        throw AppError.notFound("Generation not found.");
      },
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_A,
      caption: CAPTION_A,
      imageUrl: LOOK_A,
      toolId: "generate-caption-a",
    });
    await seedLookTurn(actor, conversation.id, JOB_B);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_B,
      caption: CAPTION_B,
      imageUrl: LOOK_B,
      toolId: "generate-caption-b",
    });

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[3]?.content).toContain(CAPTION_A);
    expect(history[3]?.content).toContain(JOB_A);
    expect(history[3]?.content).not.toContain(CAPTION_B);
    expect(history[7]?.content).toContain(CAPTION_B);
    expect(history[7]?.content).toContain(JOB_B);
    expect(history[7]?.content).not.toContain(CAPTION_A);
  });

  it("does not include another seller's job data in Claude history", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockRejectedValue(
      AppError.notFound("Generation not found."),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_A,
      caption: CAPTION_A,
      imageUrl: LOOK_A,
      toolId: "generate-caption-a",
    });

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[1]?.content).toBe("The on-model image is being created.");
    expect(history[3]?.content).toBe("Caption written");
    expect(history.map((entry) => entry.content).join("\n")).not.toContain(
      CAPTION_A,
    );
  });

  it("does not claim a finished photo is available when the completed job has no usable image", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", null),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history[1]?.content).toBe(
      "The look is completed. A finished photo is not available.",
    );
    expect(history[1]?.content).not.toContain("The look has finished.");
  });

  it("does not invent caption text when the caption tool result is missing or malformed", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", LOOK_A),
    );
    await appendAgentConversationMessageForActor(actor, conversation.id, {
      role: "assistant",
      content: "Caption written",
      parts: [
        {
          type: "tool",
          id: "generate-caption-bad",
          name: "generate_caption",
          status: "ok",
          output: { jobId: JOB_A },
        },
      ],
    });

    const history = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(history).toEqual([
      {
        role: "assistant",
        content: "Caption written",
      },
    ]);
  });

  it("returns the same rebuilt history when the same source records are rebuilt twice", async () => {
    const conversation = await createAgentConversationForActor(actor, "Diego look");
    getOnModelGenerationForActorMock.mockResolvedValue(
      generation(JOB_A, "completed", LOOK_A),
    );
    await seedLookTurn(actor, conversation.id, JOB_A);
    await seedCaptionTurn(actor, conversation.id, {
      jobId: JOB_A,
      caption: CAPTION_A,
      imageUrl: LOOK_A,
      toolId: "generate-caption-a",
    });

    const first = await buildClaudeHistoryForActor(actor, conversation.id);
    const second = await buildClaudeHistoryForActor(actor, conversation.id);
    expect(second).toEqual(first);
  });
});
