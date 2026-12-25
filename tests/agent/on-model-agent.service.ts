import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCatalogItemForActorMock,
  listCatalogItemsForActorMock,
  createOnModelGenerationForActorMock,
  getOnModelGenerationForActorMock,
  listCompletedOnModelGenerationsForUserMock,
  generateCaptionForActorMock,
  hasBufferConnectionForActorMock,
  listBufferChannelsForActorMock,
  savePrepareContentDraftForActorMock,
} = vi.hoisted(() => ({
  getCatalogItemForActorMock: vi.fn(),
  listCatalogItemsForActorMock: vi.fn(),
  createOnModelGenerationForActorMock: vi.fn(),
  getOnModelGenerationForActorMock: vi.fn(),
  listCompletedOnModelGenerationsForUserMock: vi.fn(),
  generateCaptionForActorMock: vi.fn(),
  hasBufferConnectionForActorMock: vi.fn(),
  listBufferChannelsForActorMock: vi.fn(),
  savePrepareContentDraftForActorMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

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

vi.mock("@/services/catalog/catalog-item.service", () => ({
  getCatalogItemForActor: getCatalogItemForActorMock,
  listCatalogItemsForActor: listCatalogItemsForActorMock,
}));

vi.mock(
  "@/services/on-model-generations/create-on-model-generation.service",
  () => ({
    createOnModelGenerationForActor: createOnModelGenerationForActorMock,
  }),
);

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
    listCompletedOnModelGenerationsForUser:
      listCompletedOnModelGenerationsForUserMock,
  }),
);

vi.mock("@/services/captions/generate-caption.service", () => ({
  generateCaptionForActor: generateCaptionForActorMock,
}));

vi.mock("@/services/buffer", () => ({
  hasBufferConnectionForActor: hasBufferConnectionForActorMock,
  listBufferChannelsForActor: listBufferChannelsForActorMock,
  savePrepareContentDraftForActor: savePrepareContentDraftForActorMock,
  readPrepareContentDraftForActor: vi.fn(),
}));

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  findBackgroundForAgent,
  findCatalogItemsForAgent,
  findModelForAgent,
  generateCaptionForAgent,
  preparePostDraftForAgent,
  startOnModelGenerationForAgent,
} from "@/services/agent/on-model-agent.service";

const actor = createAgentActor("user-1");
const LIVE_JOB_ID = "11111111-1111-4111-8111-111111111111";
const DUMMY_JOB_ID = "22222222-2222-4222-8222-222222222222";
const LIVE_IMAGE = "https://cdn.example.com/live-look.jpg";

describe("On-Model agent adapters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("finds a named catalog garment, model, and background separately", async () => {
    listCatalogItemsForActorMock.mockResolvedValue([
      {
        id: "top-1",
        name: "Linen shirt",
        type: "top",
        imageUrl: "https://cdn.example.com/shirt.jpg",
      },
    ]);

    await expect(
      findCatalogItemsForAgent(actor, { name: "linen shirt" }),
    ).resolves.toMatchObject({
      outcome: "found",
      match: { id: "top-1", name: "Linen shirt" },
    });
    expect(findModelForAgent(actor, { name: "Amani" })).toMatchObject({
      outcome: "found",
      match: { id: "amani", name: "Amani" },
    });
    expect(findBackgroundForAgent(actor, { name: "ivory" })).toMatchObject({
      outcome: "found",
      match: { id: "ivory", name: "Ivory" },
    });
  });

  it("maps catalog IDs and a preset model onto On-Model create", async () => {
    getCatalogItemForActorMock.mockResolvedValue({
      id: "top-1",
      name: "Linen shirt",
      type: "top",
      imageUrl: "https://cdn.example.com/shirt.jpg",
    });
    createOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "completed",
    });

    const result = await startOnModelGenerationForAgent(actor, {
      modelId: "amani",
      topItemId: "top-1",
      backgroundId: "ivory",
    });

    expect(result).toEqual({ jobId: LIVE_JOB_ID, status: "completed" });
    expect(createOnModelGenerationForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        modelSource: "preset",
        modelRef: "amani",
        modelImageUrl: "/models/Amani.png",
        topFrontUrl: "https://cdn.example.com/shirt.jpg",
        backgroundPreset: "ivory",
      }),
      expect.any(String),
    );
  });

  it("defaults to ivory when start omits a background", async () => {
    getCatalogItemForActorMock.mockResolvedValue({
      id: "top-1",
      name: "Linen shirt",
      type: "top",
      imageUrl: "https://cdn.example.com/shirt.jpg",
    });
    createOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "processing",
    });

    await startOnModelGenerationForAgent(actor, {
      modelId: "amani",
      topItemId: "top-1",
    });

    expect(createOnModelGenerationForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        backgroundPreset: "ivory",
      }),
      expect.any(String),
    );
  });

  it("reuses a pending On-Model job instead of starting another", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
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

    const result = await startOnModelGenerationForAgent(
      actor,
      {
        modelId: "amani",
        topItemId: "top-1",
      },
      {
        draftId: null,
        draft: null,
        conversationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        activeJobId: LIVE_JOB_ID,
      },
    );

    expect(result).toEqual({ jobId: LIVE_JOB_ID, status: "processing" });
    expect(createOnModelGenerationForActorMock).not.toHaveBeenCalled();
  });

  it("starts a new On-Model job after the stored job failed", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "failed",
      stage: "generating",
      output_url: null,
      output_back_url: null,
      error: "Unable to load source image.",
      error_code: "network",
      output_choice: "front",
      model_source: "preset",
      model_ref: "diego",
      model_image_url: "/models/Diego.png",
      top_front_url: "https://cdn.example.com/jacket.jpg",
      top_back_url: null,
      bottom_front_url: "https://cdn.example.com/shorts.jpg",
      bottom_back_url: null,
      project_id: "project-1",
    });
    getCatalogItemForActorMock.mockResolvedValue({
      id: "top-1",
      name: "Puffy green Jacket",
      type: "top",
      imageUrl: "https://cdn.example.com/jacket.jpg",
    });
    createOnModelGenerationForActorMock.mockResolvedValue({
      id: DUMMY_JOB_ID,
      status: "processing",
    });

    const result = await startOnModelGenerationForAgent(
      actor,
      {
        modelId: "diego",
        topItemId: "top-1",
      },
      {
        draftId: null,
        draft: null,
        conversationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        activeJobId: LIVE_JOB_ID,
      },
    );

    expect(result).toEqual({ jobId: DUMMY_JOB_ID, status: "processing" });
    expect(createOnModelGenerationForActorMock).toHaveBeenCalled();
  });

  it("refuses caption for an incomplete job", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "processing",
      output_url: null,
      output_back_url: null,
      error: null,
    });

    await expect(generateCaptionForAgent(actor, LIVE_JOB_ID)).rejects.toThrow(
      "processing",
    );
    expect(generateCaptionForActorMock).not.toHaveBeenCalled();
  });

  it("refuses dummy output and points caption at a completed live job", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: DUMMY_JOB_ID,
      status: "completed",
      output_url: "/dummy/front.jpeg",
      output_back_url: null,
      error: null,
    });
    listCompletedOnModelGenerationsForUserMock.mockResolvedValue([
      { id: LIVE_JOB_ID, output_url: LIVE_IMAGE },
    ]);

    await expect(generateCaptionForAgent(actor, DUMMY_JOB_ID)).rejects.toThrow(
      LIVE_JOB_ID,
    );
    expect(generateCaptionForActorMock).not.toHaveBeenCalled();
  });

  it("captions a completed look with garment names and the finished image", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "completed",
      output_url: LIVE_IMAGE,
      output_back_url: null,
      error: null,
      model_ref: "diego",
      top_front_url:
        "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/top-1.jpg",
      bottom_front_url:
        "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/bottom-1.webp",
    });
    getCatalogItemForActorMock.mockImplementation(
      async (_actor: unknown, itemId: string) => {
        if (itemId === "top-1") {
          return { id: "top-1", name: "Red Nike jacket", type: "top" };
        }
        if (itemId === "bottom-1") {
          return { id: "bottom-1", name: "Sea blue Jeans", type: "bottom" };
        }
        throw AppError.notFound("Catalog item not found.");
      },
    );
    generateCaptionForActorMock.mockResolvedValue({
      caption: "A red Nike jacket with sea blue jeans.",
    });

    await expect(generateCaptionForAgent(actor, LIVE_JOB_ID)).resolves.toEqual({
      jobId: LIVE_JOB_ID,
      caption: "A red Nike jacket with sea blue jeans.",
      imageUrl: LIVE_IMAGE,
      sharedAcrossChannels: true,
    });
    expect(generateCaptionForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        imageUrls: [LIVE_IMAGE],
        selectedProducts: "Red Nike jacket, Sea blue Jeans",
        instructions: expect.stringContaining("Red Nike jacket"),
      }),
      expect.any(String),
    );
    const captionInput = generateCaptionForActorMock.mock.calls[0]?.[1] as {
      instructions?: string;
    };
    expect(captionInput.instructions).toContain("Sea blue Jeans");
    expect(captionInput.instructions).not.toContain("Diego");
    expect(captionInput.instructions).not.toContain("Unknown");
    expect(createOnModelGenerationForActorMock).not.toHaveBeenCalled();
  });

  it("omits a missing garment name from caption instructions", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "completed",
      output_url: LIVE_IMAGE,
      output_back_url: null,
      error: null,
      model_ref: "diego",
      top_front_url:
        "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/top-1.jpg",
      bottom_front_url:
        "https://cdn.example.com/storage/v1/object/public/generations/user-1/uploads/missing.webp",
    });
    getCatalogItemForActorMock.mockImplementation(
      async (_actor: unknown, itemId: string) => {
        if (itemId === "top-1") {
          return { id: "top-1", name: "Red Nike jacket", type: "top" };
        }
        throw AppError.notFound("Catalog item not found.");
      },
    );
    generateCaptionForActorMock.mockResolvedValue({
      caption: "A red Nike jacket.",
    });

    await generateCaptionForAgent(actor, LIVE_JOB_ID);

    expect(generateCaptionForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        imageUrls: [LIVE_IMAGE],
        selectedProducts: "Red Nike jacket",
        instructions: expect.stringContaining("Red Nike jacket"),
      }),
      expect.any(String),
    );
    const captionInput = generateCaptionForActorMock.mock.calls[0]?.[1] as {
      instructions?: string;
    };
    expect(captionInput.instructions).not.toContain("Sea blue Jeans");
    expect(captionInput.instructions).not.toContain("Unknown");
  });

  it("rejects caption generation when the job belongs to another seller", async () => {
    getOnModelGenerationForActorMock.mockRejectedValue(
      AppError.notFound("Generation not found."),
    );

    await expect(generateCaptionForAgent(actor, LIVE_JOB_ID)).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
    expect(generateCaptionForActorMock).not.toHaveBeenCalled();
  });

  it("saves a shared-caption draft and never publishes", async () => {
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: LIVE_JOB_ID,
      status: "completed",
      stage: "saving",
      output_url: LIVE_IMAGE,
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
    hasBufferConnectionForActorMock.mockResolvedValue(true);
    listBufferChannelsForActorMock.mockResolvedValue([
      {
        id: "ch-ig",
        service: "instagram",
        name: "Shop",
        organizationName: "Pakpush",
      },
    ]);
    savePrepareContentDraftForActorMock.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });

    const session = {
      draftId: null,
      draft: null,
      conversationId: null,
      activeJobId: null,
    };
    const result = await preparePostDraftForAgent(actor, session, {
      jobId: LIVE_JOB_ID,
      channelIds: ["ch-ig"],
      caption: "Linen look",
      when: "now",
    });

    expect(result.status).toBe("waiting_for_approval");
    expect(savePrepareContentDraftForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        selectedChannelIds: ["ch-ig"],
        editSeparately: false,
        channels: {
          "ch-ig": expect.objectContaining({
            imageUrls: [LIVE_IMAGE],
            caption: "Linen look",
            mode: "now",
          }),
        },
      }),
    );
  });
});
