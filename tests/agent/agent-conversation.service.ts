import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const tables = vi.hoisted(() => {
  const conversations: Record<string, unknown>[] = [];
  const messages: Record<string, unknown>[] = [];
  const accessedTables: string[] = [];
  const storageRemove = vi.fn();
  let nextId = 1;

  function reset() {
    conversations.length = 0;
    messages.length = 0;
    accessedTables.length = 0;
    storageRemove.mockReset();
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
      from(table: string) {
        accessedTables.push(table);
        if (table !== "agent_conversations" && table !== "agent_messages") {
          throw new Error(`Chat storage must not touch ${table}.`);
        }

        const filters: { column: string; value: unknown }[] = [];
        let orderColumn: string | null = null;
        let ascending = true;
        let insertPayload: Record<string, unknown> | null = null;
        let updatePayload: Record<string, unknown> | null = null;
        let deleting = false;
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
          delete() {
            deleting = true;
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
              if (deleting) {
                const removed = rows.filter((entry) => matches(entry, filters));
                for (const row of removed) {
                  const index = rows.indexOf(row);
                  if (index !== -1) {
                    rows.splice(index, 1);
                  }
                }
                if (table === "agent_conversations") {
                  for (const row of removed) {
                    for (let index = messages.length - 1; index >= 0; index -= 1) {
                      if (messages[index]?.conversation_id === row.id) {
                        messages.splice(index, 1);
                      }
                    }
                  }
                }
                return Promise.resolve(resolve({ data: null, error: null }));
              }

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
      storage: {
        from() {
          return {
            remove: storageRemove,
          };
        },
      },
    };
  }

  return {
    conversations,
    messages,
    accessedTables,
    storageRemove,
    reset,
    createAdminSupabaseClient,
  };
});

const deletePrepareContentDraftForActorMock = vi.hoisted(() => vi.fn());
const deleteOnModelGenerationForActorMock = vi.hoisted(() => vi.fn());
const deleteCatalogItemForActorMock = vi.hoisted(() => vi.fn());
const removeSucceededBufferPublishForActorMock = vi.hoisted(() => vi.fn());

vi.mock("@/services/buffer/prepare-content-draft.service", () => ({
  deletePrepareContentDraft: deletePrepareContentDraftForActorMock,
  readPrepareContentDraftForActor: vi.fn(),
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-write.service",
  () => ({
    deleteOnModelGeneration: deleteOnModelGenerationForActorMock,
  }),
);

vi.mock("@/services/catalog/catalog-item.service", () => ({
  deleteCatalogItem: deleteCatalogItemForActorMock,
}));

vi.mock("@/services/buffer/buffer-publish.service", () => ({
  removeSucceededBufferPublish: removeSucceededBufferPublishForActorMock,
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

import { AppError } from "@/lib/errors";
import { createUiActor } from "@/services/actors/create-ui-actor";
import {
  appendAgentConversationMessageForActor,
  completeCheckingImageStatusForActor,
  createAgentConversationForActor,
  deleteAgentConversationForActor,
  getAgentConversationForActor,
  getAgentConversationJobContextForActor,
  listAgentConversationsForActor,
  updateAgentConversationActivityForActor,
  updateAgentConversationJobForActor,
} from "@/services/agent/agent-conversation.service";

describe("agent conversation service", () => {
  beforeEach(() => {
    tables.reset();
    getOnModelGenerationForActorMock.mockReset();
  });

  it("lists only the signed-in seller's chats", async () => {
    const owner = createUiActor("user-1");
    const other = createUiActor("user-2");
    await createAgentConversationForActor(owner, "Linen look");
    await createAgentConversationForActor(other, "Other seller");

    await expect(listAgentConversationsForActor(owner)).resolves.toEqual([
      expect.objectContaining({ title: "Linen look" }),
    ]);
  });

  it("does not let another seller open a chat", async () => {
    const owner = createUiActor("user-1");
    const other = createUiActor("user-2");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "user",
      content: "Dress Amani in linen",
    });

    await expect(
      getAgentConversationForActor(other, conversation.id),
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      getAgentConversationJobContextForActor(other, conversation.id),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("returns saved messages for the owner", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "user",
      content: "Dress Amani in linen",
    });

    const detail = await getAgentConversationForActor(owner, conversation.id);
    expect(detail.messages).toEqual([
      expect.objectContaining({
        role: "user",
        content: "Dress Amani in linen",
        parts: [],
      }),
    ]);
  });

  it("returns saved assistant tool parts for the owner", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "dummy-list-catalog",
          name: "list_catalog_items",
          status: "ok",
          output: { items: [{ name: "Linen shirt" }] },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
        },
        { type: "text", text: "The on-model image is being created." },
      ],
    });

    await completeCheckingImageStatusForActor(owner, conversation.id, {
      status: "completed",
    });

    const detail = await getAgentConversationForActor(owner, conversation.id);
    expect(detail.messages[0]?.parts).toEqual([
      expect.objectContaining({
        name: "list_catalog_items",
        status: "ok",
      }),
      expect.objectContaining({
        name: "get_generation_status",
        status: "ok",
      }),
      expect.objectContaining({
        type: "text",
        text: "The on-model image is being created.",
      }),
    ]);
  });

  it("saves the latest status line on the chat", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );

    await updateAgentConversationActivityForActor(
      owner,
      conversation.id,
      "Looking for images in the catalog",
    );

    await expect(
      getAgentConversationForActor(owner, conversation.id),
    ).resolves.toEqual(
      expect.objectContaining({
        activityText: "Looking for images in the catalog",
      }),
    );
  });

  it("stores the On-Model job on the chat", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    const jobId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: jobId,
      status: "processing",
      stage: "generating",
      output_url: null,
      output_back_url: null,
      error: null,
      error_code: null,
      output_choice: "front",
      model_source: "preset",
      model_ref: "amani",
      model_image_url: "/models/Amani.png",
      top_front_url: "https://cdn.example.com/shirt.jpg",
      top_back_url: null,
      bottom_front_url: null,
      bottom_back_url: null,
      project_id: "project-1",
    });

    await updateAgentConversationJobForActor(owner, conversation.id, jobId);

    await expect(
      getAgentConversationForActor(owner, conversation.id),
    ).resolves.toEqual(
      expect.objectContaining({
        jobId,
        jobStatus: "processing",
        activityText: "Creating the on-model image",
      }),
    );
  });

  it("shows each finished look from that look's own job", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Two looks",
    );
    const firstJobId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const secondJobId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    getOnModelGenerationForActorMock.mockImplementation(
      async (_actor: unknown, jobId: string) => ({
        id: jobId,
        status: "completed",
        stage: "generating",
        output_url: "https://cdn.example.com/look.jpg",
        output_back_url: null,
        error: null,
        error_code: null,
        output_choice: "front",
        model_source: "preset",
        model_ref: "sade",
        model_image_url: "/models/Sade.png",
        top_front_url: "https://cdn.example.com/jacket.jpg",
        top_back_url: null,
        bottom_front_url: null,
        bottom_back_url: null,
        project_id: "project-1",
      }),
    );

    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "start-first",
          name: "start_on_model_generation",
          status: "ok",
          output: { jobId: firstJobId, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
          output: { jobId: firstJobId, status: "processing" },
        },
      ],
    });
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "start-second",
          name: "start_on_model_generation",
          status: "ok",
          output: { jobId: secondJobId, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
          output: { jobId: secondJobId, status: "processing" },
        },
      ],
    });
    await updateAgentConversationJobForActor(
      owner,
      conversation.id,
      secondJobId,
    );

    const detail = await getAgentConversationForActor(owner, conversation.id);
    expect(detail.jobId).toBe(secondJobId);
    expect(detail.messages[0]?.parts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "get_generation_status",
          status: "ok",
          output: expect.objectContaining({
            jobId: firstJobId,
            status: "completed",
          }),
        }),
      ]),
    );
    expect(detail.messages[1]?.parts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "get_generation_status",
          status: "ok",
          output: expect.objectContaining({
            jobId: secondJobId,
            status: "completed",
          }),
        }),
      ]),
    );
  });

  it("stops checking a look that is no longer there", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Two looks",
    );
    const firstJobId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const secondJobId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    getOnModelGenerationForActorMock.mockImplementation(
      async (_actor: unknown, jobId: string) => {
        if (jobId === secondJobId) {
          throw AppError.notFound("Generation not found.");
        }
        return {
          id: jobId,
          status: "completed",
          stage: "generating",
          output_url: "https://cdn.example.com/look.jpg",
          output_back_url: null,
          error: null,
          error_code: null,
          output_choice: "front",
          model_source: "preset",
          model_ref: "sade",
          model_image_url: "/models/Sade.png",
          top_front_url: "https://cdn.example.com/jacket.jpg",
          top_back_url: null,
          bottom_front_url: null,
          bottom_back_url: null,
          project_id: "project-1",
        };
      },
    );

    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "start-first",
          name: "start_on_model_generation",
          status: "ok",
          output: { jobId: firstJobId, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
          output: { jobId: firstJobId, status: "processing" },
        },
      ],
    });
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "assistant",
      content: "The on-model image is being created.",
      parts: [
        {
          type: "tool",
          id: "start-second",
          name: "start_on_model_generation",
          status: "ok",
          output: { jobId: secondJobId, status: "processing" },
        },
        {
          type: "tool",
          id: "checking-image-status",
          name: "get_generation_status",
          status: "running",
          output: { jobId: secondJobId, status: "processing" },
        },
      ],
    });
    await updateAgentConversationJobForActor(
      owner,
      conversation.id,
      secondJobId,
    );

    const detail = await getAgentConversationForActor(owner, conversation.id);
    expect(detail.messages[0]?.parts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "get_generation_status",
          status: "ok",
          output: expect.objectContaining({
            jobId: firstJobId,
            status: "completed",
          }),
        }),
      ]),
    );
    expect(detail.messages[1]?.parts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "get_generation_status",
          status: "error",
          output: expect.objectContaining({
            jobId: secondJobId,
            status: "failed",
            error: "This look is no longer available.",
          }),
        }),
      ]),
    );
  });

  it("deletes only the signed-in seller's chat", async () => {
    const owner = createUiActor("user-1");
    const other = createUiActor("user-2");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "user",
      content: "Dress Amani in linen",
    });

    await expect(
      deleteAgentConversationForActor(other, conversation.id),
    ).rejects.toBeInstanceOf(AppError);
    await expect(listAgentConversationsForActor(owner)).resolves.toEqual([
      expect.objectContaining({ id: conversation.id }),
    ]);

    await expect(
      deleteAgentConversationForActor(owner, conversation.id),
    ).resolves.toEqual({ id: conversation.id });
    await expect(listAgentConversationsForActor(owner)).resolves.toEqual([]);
    await expect(
      getAgentConversationForActor(owner, conversation.id),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("deletes only the chat and its messages", async () => {
    const owner = createUiActor("user-1");
    const conversation = await createAgentConversationForActor(
      owner,
      "Linen look",
    );
    await appendAgentConversationMessageForActor(owner, conversation.id, {
      role: "user",
      content: "Dress Amani in linen",
    });

    const row = tables.conversations.find(
      (entry) => entry.id === conversation.id,
    );
    expect(row).toBeTruthy();
    if (row) {
      row.active_job_id = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
      row.draft_id = "11111111-1111-4111-8111-111111111111";
    }

    tables.accessedTables.length = 0;
    deletePrepareContentDraftForActorMock.mockReset();
    deleteOnModelGenerationForActorMock.mockReset();
    deleteCatalogItemForActorMock.mockReset();
    removeSucceededBufferPublishForActorMock.mockReset();

    await expect(
      deleteAgentConversationForActor(owner, conversation.id),
    ).resolves.toEqual({ id: conversation.id });

    expect(tables.conversations).toEqual([]);
    expect(tables.messages).toEqual([]);
    expect(tables.accessedTables).toEqual([
      "agent_conversations",
      "agent_conversations",
    ]);
    expect(tables.storageRemove).not.toHaveBeenCalled();
    expect(deletePrepareContentDraftForActorMock).not.toHaveBeenCalled();
    expect(deleteOnModelGenerationForActorMock).not.toHaveBeenCalled();
    expect(deleteCatalogItemForActorMock).not.toHaveBeenCalled();
    expect(removeSucceededBufferPublishForActorMock).not.toHaveBeenCalled();
    expect(getOnModelGenerationForActorMock).not.toHaveBeenCalled();
  });
});
