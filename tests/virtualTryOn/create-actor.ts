import { beforeEach, describe, expect, it, vi } from "vitest";
import { getModelById } from "@/features/models/catalog";
import { CUSTOM_PRODUCT_REF, getProductById } from "@/features/products/catalog";

const {
  attachMock,
  createMock,
  createProjectMock,
  claimMock,
  markSucceededMock,
  getByIdMock,
  markGeneratingMock,
  afterMock,
  processDummyMock,
  reserveMock,
} = vi.hoisted(() => ({
  attachMock: vi.fn(),
  createMock: vi.fn(),
  createProjectMock: vi.fn(),
  claimMock: vi.fn(),
  markSucceededMock: vi.fn(),
  getByIdMock: vi.fn(),
  markGeneratingMock: vi.fn(),
  afterMock: vi.fn(),
  processDummyMock: vi.fn(),
  reserveMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("next/server", () => ({
  after: afterMock,
}));

vi.mock("@/lib/generations/mode", () => ({
  getGenerationMode: () => "live",
}));

vi.mock(
  "@/services/virtual-try-on-generations/virtual-try-on-generation-write.service",
  () => ({
    attachVirtualTryOnGenerationAssets: attachMock,
    createVirtualTryOnGeneration: createMock,
    markVirtualTryOnGenerationFailed: vi.fn(),
    markVirtualTryOnGenerationGenerating: markGeneratingMock,
  }),
);

vi.mock(
  "@/services/virtual-try-on-generations/virtual-try-on-generation-read.service",
  () => ({
    getVirtualTryOnGenerationById: getByIdMock,
  }),
);

vi.mock(
  "@/services/virtual-try-on-generations/dummy-virtual-try-on-generation.service",
  () => ({
    processDummyVirtualTryOnGeneration: processDummyMock,
  }),
);

vi.mock(
  "@/services/virtual-try-on-generations/live-virtual-try-on-generation.service",
  () => ({
    processLiveVirtualTryOnGeneration: vi.fn(),
  }),
);

vi.mock(
  "@/services/virtual-try-on-generations/virtual-try-on-operations.service",
  () => ({
    claimVirtualTryOnOperation: claimMock,
    fingerprintVirtualTryOnCreateInput: vi.fn(() => "fp"),
    markVirtualTryOnOperationSucceeded: markSucceededMock,
    markVirtualTryOnOperationFailed: vi.fn(),
  }),
);

vi.mock("@/services/projects", () => ({
  createProject: createProjectMock,
  getProjectById: vi.fn(),
}));

vi.mock("@/services/usage", () => ({
  getUserPlan: vi.fn().mockResolvedValue("free"),
  assertHasCredits: vi.fn().mockResolvedValue({ balance: 50, updatedAt: null }),
  reserveCreditsForGeneration: reserveMock,
}));

import { createVirtualTryOnGenerationForActor } from "@/services/virtual-try-on-generations/create-virtual-try-on-generation.service";

const USER_ID = "a23bc8cc-d878-43ec-8b1f-d7c137f9a856";
const PROJECT_ID = "923bc8cc-d878-43ec-8b1f-d7c137f9a856";
const ACTOR = { userId: USER_ID, kind: "user" as const, source: "ui" as const };
const KEY = "11111111-1111-4111-8111-111111111111";

function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    user_id: USER_ID,
    project_id: PROJECT_ID,
    model_source: "preset",
    model_ref: "amani",
    model_image_url: getModelById("amani")?.imageUrl ?? null,
    product_source: "preset",
    product_ref: "orange-glasses",
    product_image_url: getProductById("orange-glasses")?.imageUrl ?? null,
    clothing_image_url: null,
    status: "processing",
    stage: "generating",
    output_url: null,
    error: null,
    error_code: null,
    generation_note: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: null,
    ...overrides,
  };
}

const createInput = {
  modelSource: "preset" as const,
  modelRef: "amani",
  modelImageUrl: "https://cdn.example.com/caller-model.jpg",
  productSource: "preset" as const,
  productRef: "orange-glasses",
  productImageUrl: "https://cdn.example.com/caller-glasses.jpg",
  projectName: "Look 1",
};

describe("createVirtualTryOnGenerationForActor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProjectMock.mockResolvedValue({
      id: PROJECT_ID,
      tool: "virtual_try_on",
    });
    claimMock.mockResolvedValue({
      kind: "run",
      operation: { id: "op-1" },
    });
    markSucceededMock.mockResolvedValue(undefined);
    afterMock.mockImplementation(() => undefined);
    reserveMock.mockResolvedValue({
      id: "res-1",
      generationId: "gen-1",
      tool: "virtual_try_on",
      amountReserved: 3,
      amountSettled: 0,
      billingPlan: "free",
      availableBalance: 47,
      alreadyReserved: false,
    });
  });

  it("creates, attaches catalog assets, reserves credits, and schedules live processing", async () => {
    const row = baseRow();
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);
    markGeneratingMock.mockResolvedValue(row);

    const view = await createVirtualTryOnGenerationForActor(
      ACTOR,
      createInput,
      KEY,
    );

    expect(createProjectMock).toHaveBeenCalledWith(USER_ID, {
      tool: "virtual_try_on",
      name: "Look 1",
    });
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(reserveMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tool: "virtual_try_on",
        amount: 2,
        generationId: row.id,
      }),
    );
    expect(attachMock).toHaveBeenCalledWith(
      row.id,
      expect.objectContaining({
        modelSource: "preset",
        modelRef: "amani",
        modelImageUrl: getModelById("amani")?.imageUrl,
        productSource: "preset",
        productRef: "orange-glasses",
        productImageUrl: getProductById("orange-glasses")?.imageUrl,
      }),
      USER_ID,
    );
    expect(afterMock).toHaveBeenCalledTimes(1);
    expect(markSucceededMock).toHaveBeenCalledWith(
      expect.objectContaining({ generationId: row.id }),
    );
    expect(view.id).toBe(row.id);
  });

  it("keeps uploaded glasses URLs under the custom product ref", async () => {
    const row = baseRow({
      product_source: "upload",
      product_ref: CUSTOM_PRODUCT_REF,
      product_image_url: "https://cdn.example.com/my-glasses.jpg",
      clothing_image_url: "https://cdn.example.com/top.jpg",
    });
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);
    markGeneratingMock.mockResolvedValue(row);

    await createVirtualTryOnGenerationForActor(
      ACTOR,
      {
        modelSource: "preset",
        modelRef: "amani",
        modelImageUrl: "https://cdn.example.com/caller-model.jpg",
        productSource: "upload",
        productRef: CUSTOM_PRODUCT_REF,
        productImageUrl: "https://cdn.example.com/my-glasses.jpg",
        clothingImageUrl: "https://cdn.example.com/top.jpg",
        projectName: "Look 2",
      },
      KEY,
    );

    expect(attachMock).toHaveBeenCalledWith(
      row.id,
      expect.objectContaining({
        productSource: "upload",
        productRef: CUSTOM_PRODUCT_REF,
        productImageUrl: "https://cdn.example.com/my-glasses.jpg",
        clothingImageUrl: "https://cdn.example.com/top.jpg",
      }),
      USER_ID,
    );
  });

  it("replays a succeeded create without scheduling again", async () => {
    const row = baseRow();
    claimMock.mockResolvedValue({
      kind: "replay",
      generationId: row.id,
    });
    getByIdMock.mockResolvedValue(row);

    const view = await createVirtualTryOnGenerationForActor(
      ACTOR,
      createInput,
      KEY,
    );

    expect(createMock).not.toHaveBeenCalled();
    expect(afterMock).not.toHaveBeenCalled();
    expect(view.id).toBe(row.id);
  });

  it("rejects a missing Idempotency-Key", async () => {
    await expect(
      createVirtualTryOnGenerationForActor(ACTOR, createInput, "  "),
    ).rejects.toThrow("Idempotency-Key is required.");
    expect(claimMock).not.toHaveBeenCalled();
  });
});
