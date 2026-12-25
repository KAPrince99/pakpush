import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  getAgentConversationJobContextForActorMock,
  getOnModelGenerationForActorMock,
  getCatalogItemForActorMock,
} = vi.hoisted(() => ({
  getAgentConversationJobContextForActorMock: vi.fn(),
  getOnModelGenerationForActorMock: vi.fn(),
  getCatalogItemForActorMock: vi.fn(),
}));

vi.mock("@/services/agent/agent-conversation.service", () => ({
  getAgentConversationJobContextForActor:
    getAgentConversationJobContextForActorMock,
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

vi.mock("@/services/catalog/catalog-item.service", () => ({
  getCatalogItemForActor: getCatalogItemForActorMock,
}));

vi.mock("@/services/storage/generation-storage.service", () => ({
  getGenerationStoragePath: (url: string) => {
    const marker = "/storage/v1/object/public/generations/";
    const index = url.indexOf(marker);
    return index === -1 ? null : url.slice(index + marker.length);
  },
  isCatalogStoragePath: (path: string) => {
    const segments = path.split("/").filter(Boolean);
    return segments.length >= 3 && segments[1] === "catalog";
  },
}));

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  finishedLookCaptionInstructions,
  getFinishedLookForConversation,
  getFinishedLookForJob,
} from "@/services/agent/finished-look.service";
import { sellerAgentSystemPrompt } from "@/services/agent/seller-agent-prompt";

const CONVERSATION_ID = "29fd4fc5-5f33-4ffa-8ebb-5b108bdc606b";
const JOB_ID = "8c7c94d8-564a-4b2f-bde6-6d924f29c24e";
const TOP_ID = "85f2ae80-fc10-4d36-932b-34233c62a5b3";
const BOTTOM_ID = "5a89d268-a570-4a1c-95d1-dc69daac7451";
const TOP_URL = `https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/${TOP_ID}.jpg`;
const BOTTOM_URL = `https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/${BOTTOM_ID}.webp`;
const OUTPUT_URL =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/8c7c94d8-564a-4b2f-bde6-6d924f29c24e/output.webp";

function diegoMessages() {
  return [
    {
      id: "11111111-1111-4111-8111-111111111111",
      role: "user" as const,
      content: "Dress Diego in the sea blue jeans and red nike jacket",
      createdAt: "2026-12-25T02:08:00.000Z",
      parts: [],
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      role: "assistant" as const,
      content: "The on-model image is being created.",
      createdAt: "2026-12-25T02:08:10.000Z",
      parts: [
        {
          type: "tool" as const,
          id: "find-model",
          name: "find_model" as const,
          status: "ok" as const,
          output: {
            outcome: "found",
            match: { id: "diego", name: "Diego" },
          },
        },
        {
          type: "tool" as const,
          id: "find-jeans",
          name: "find_catalog_items" as const,
          status: "ok" as const,
          output: {
            outcome: "found",
            match: { id: BOTTOM_ID, name: "Sea blue Jeans", type: "bottom" },
          },
        },
        {
          type: "tool" as const,
          id: "find-jacket",
          name: "find_catalog_items" as const,
          status: "ok" as const,
          output: {
            outcome: "found",
            match: { id: TOP_ID, name: "Red Nike jacket", type: "top" },
          },
        },
        {
          type: "tool" as const,
          id: "start-look",
          name: "start_on_model_generation" as const,
          status: "ok" as const,
          input: {
            modelId: "diego",
            topItemId: TOP_ID,
            bottomItemId: BOTTOM_ID,
          },
          output: { jobId: JOB_ID, status: "processing" },
        },
      ],
    },
  ];
}

function completedGeneration(
  overrides: Record<string, unknown> = {},
) {
  return {
    id: JOB_ID,
    user_id: "user-1",
    model_ref: "diego",
    top_front_url: TOP_URL,
    bottom_front_url: BOTTOM_URL,
    status: "completed",
    output_url: OUTPUT_URL,
    output_back_url: null,
    ...overrides,
  };
}

describe("finished look service", () => {
  const actor = createAgentActor("user-1");

  beforeEach(() => {
    getAgentConversationJobContextForActorMock.mockReset();
    getOnModelGenerationForActorMock.mockReset();
    getCatalogItemForActorMock.mockReset();
    getAgentConversationJobContextForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      activeJobId: JOB_ID,
      messages: diegoMessages(),
    });
    getOnModelGenerationForActorMock.mockResolvedValue(completedGeneration());
    getCatalogItemForActorMock.mockImplementation(
      async (_actor: unknown, itemId: string) => {
        if (itemId === TOP_ID) {
          return { id: TOP_ID, name: "Red Nike jacket", type: "top" };
        }
        if (itemId === BOTTOM_ID) {
          return { id: BOTTOM_ID, name: "Sea blue Jeans", type: "bottom" };
        }
        throw AppError.notFound("Catalog item not found.");
      },
    );
  });

  it("returns Diego and both garment names for a completed look", async () => {
    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toEqual({
      jobId: JOB_ID,
      status: "completed",
      model: { ref: "diego", name: "Diego" },
      garments: {
        top: { name: "Red Nike jacket" },
        bottom: { name: "Sea blue Jeans" },
      },
      image: { ready: true, frontUrl: OUTPUT_URL },
    });
  });

  it("leaves a missing top unknown and still resolves the bottom", async () => {
    getAgentConversationJobContextForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      activeJobId: JOB_ID,
      messages: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          role: "assistant",
          content: "The on-model image is being created.",
          createdAt: "2026-12-25T02:08:10.000Z",
          parts: [
            {
              type: "tool",
              id: "start-look",
              name: "start_on_model_generation",
              status: "ok",
              input: { modelId: "diego", bottomItemId: BOTTOM_ID },
              output: { jobId: JOB_ID, status: "processing" },
            },
          ],
        },
      ],
    });
    getOnModelGenerationForActorMock.mockResolvedValue(
      completedGeneration({
        top_front_url:
          "https://cdn.example.com/storage/v1/object/public/generations/user-1/uploads/missing.jpg",
      }),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toEqual(
      expect.objectContaining({
        garments: {
          top: null,
          bottom: { name: "Sea blue Jeans" },
        },
      }),
    );
  });

  it("returns no finished look while the job is processing", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue(
      completedGeneration({ status: "processing", output_url: null }),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toBeNull();
  });

  it("returns no finished look after a failed job", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue(
      completedGeneration({ status: "failed", output_url: null }),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toBeNull();
  });

  it("returns null when the chat has no active job", async () => {
    getAgentConversationJobContextForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      activeJobId: null,
      messages: [],
    });

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toBeNull();
    expect(getOnModelGenerationForActorMock).not.toHaveBeenCalled();
  });

  it("returns null when the job belongs to another seller", async () => {
    getOnModelGenerationForActorMock.mockRejectedValue(
      AppError.notFound("Generation not found."),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toBeNull();
  });

  it("rejects a conversation that belongs to another seller", async () => {
    getAgentConversationJobContextForActorMock.mockRejectedValue(
      AppError.notFound("That chat is no longer available."),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("does not treat a completed job without an output image as ready", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue(
      completedGeneration({ output_url: null }),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toBeNull();
  });

  it("does not invent a model name when the model reference is missing", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue(
      completedGeneration({ model_ref: null }),
    );
    getAgentConversationJobContextForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      activeJobId: JOB_ID,
      messages: [],
    });

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toEqual(
      expect.objectContaining({
        model: { ref: "", name: "Unknown" },
      }),
    );
  });

  it("uses same-job find-tool names when the catalog match is missing", async () => {
    getCatalogItemForActorMock.mockRejectedValue(
      AppError.notFound("Catalog item not found."),
    );

    await expect(
      getFinishedLookForConversation(actor, CONVERSATION_ID),
    ).resolves.toEqual(
      expect.objectContaining({
        garments: {
          top: { name: "Red Nike jacket" },
          bottom: { name: "Sea blue Jeans" },
        },
      }),
    );
  });

  it("loads a completed job for this seller without a conversation", async () => {
    await expect(getFinishedLookForJob(actor, JOB_ID)).resolves.toEqual({
      jobId: JOB_ID,
      status: "completed",
      model: { ref: "diego", name: "Diego" },
      garments: {
        top: { name: "Red Nike jacket" },
        bottom: { name: "Sea blue Jeans" },
      },
      image: { ready: true, frontUrl: OUTPUT_URL },
    });
  });

  it("builds caption instructions from garment names and leaves the model out", async () => {
    const look = await getFinishedLookForJob(actor, JOB_ID);
    const instructions = finishedLookCaptionInstructions(look!);

    expect(instructions).toContain("Red Nike jacket");
    expect(instructions).toContain("Sea blue Jeans");
    expect(instructions).not.toContain("Diego");
    expect(instructions).not.toContain("Unknown");
    expect(instructions.length).toBeLessThanOrEqual(500);
  });

  it("puts the finished look into the system prompt", async () => {
    const finishedLook = await getFinishedLookForConversation(
      actor,
      CONVERSATION_ID,
    );
    const prompt = sellerAgentSystemPrompt(JOB_ID, "completed", finishedLook);

    expect(prompt).toContain("## Current Conversation's Finished Look");
    expect(prompt).toContain(`Job ID: ${JOB_ID}`);
    expect(prompt).toContain("Model: Diego");
    expect(prompt).toContain("Top: Red Nike jacket");
    expect(prompt).toContain("Bottom: Sea blue Jeans");
    expect(prompt).toContain("Image: Ready");
    expect(prompt).toContain(
      "Do not start another On-Model generation simply because the seller asks for a caption.",
    );
    expect(prompt).not.toContain("null");
  });
});
