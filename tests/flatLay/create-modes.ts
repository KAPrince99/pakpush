import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  attachMock,
  createMock,
  detectProductsMock,
  saveDetectionMock,
  saveMultiMock,
  processDummyMock,
  createProjectMock,
  afterMock,
  claimMock,
  markSucceededMock,
  markFailedMock,
  getByIdMock,
} = vi.hoisted(() => ({
  attachMock: vi.fn(),
  createMock: vi.fn(),
  detectProductsMock: vi.fn(),
  saveDetectionMock: vi.fn(),
  saveMultiMock: vi.fn(),
  processDummyMock: vi.fn(),
  createProjectMock: vi.fn(),
  afterMock: vi.fn(),
  claimMock: vi.fn(),
  markSucceededMock: vi.fn(),
  markFailedMock: vi.fn(),
  getByIdMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("next/server", () => ({
  after: afterMock,
}));

vi.mock("@/lib/generations/mode", () => ({
  getGenerationMode: () => "live",
}));

vi.mock("@/lib/ai/flat-lay/detect-products", () => ({
  detectFlatLayProducts: detectProductsMock,
}));

vi.mock("@/services/flat-lay-generations/flat-lay-generation-write.service", () => ({
  attachFlatLayGenerationAssets: attachMock,
  createFlatLayGeneration: createMock,
  getFlatLayGenerationById: getByIdMock,
  markFlatLayGenerationFailed: vi.fn(),
  saveFlatLayGenerationDetection: saveDetectionMock,
  saveFlatLayGenerationMultiDetection: saveMultiMock,
}));

vi.mock("@/services/flat-lay-generations/dummy-flat-lay-generation.service", () => ({
  processDummyFlatLayGeneration: processDummyMock,
}));

vi.mock("@/services/flat-lay-generations/live-flat-lay-generation.service", () => ({
  processLiveFlatLayGeneration: vi.fn(),
}));

vi.mock("@/services/flat-lay-generations/flat-lay-operations.service", () => ({
  claimFlatLayOperation: claimMock,
  fingerprintFlatLayCreateInput: vi.fn(() => "fp"),
  markFlatLayOperationSucceeded: markSucceededMock,
  markFlatLayOperationFailed: markFailedMock,
}));

vi.mock("@/services/projects", () => ({
  createProject: createProjectMock,
  getProjectById: vi.fn(),
}));

vi.mock("@/services/usage", () => ({
  getUserPlan: vi.fn().mockResolvedValue("free"),
  assertHasCredits: vi.fn().mockResolvedValue({ balance: 50, updatedAt: null }),
  reserveCreditsForGeneration: vi.fn().mockResolvedValue({
    id: "res-1",
    generationId: "gen-1",
    tool: "flat_lay",
    amountReserved: 2,
    amountSettled: 0,
    billingPlan: "free",
    availableBalance: 48,
    alreadyReserved: false,
  }),
}));

import { createFlatLayGenerationForActor } from "@/services/flat-lay-generations/create-flat-lay-generation.service";

const USER_ID = "a23bc8cc-d878-43ec-8b1f-d7c137f9a856";
const PROJECT_ID = "923bc8cc-d878-43ec-8b1f-d7c137f9a856";
const ACTOR = { userId: USER_ID, kind: "user" as const, source: "ui" as const };
const KEY = "11111111-1111-4111-8111-111111111111";

const multiDetection = {
  compositionType: "outfit" as const,
  products: [
    {
      category: "clothing" as const,
      clothingSubtype: "tops" as const,
      productType: "shirt",
      recommendedPresentation: "flat lay",
      confidence: 0.9,
      imageIndex: 0,
    },
    {
      category: "clothing" as const,
      clothingSubtype: "bottoms" as const,
      productType: "trousers",
      recommendedPresentation: "flat lay",
      confidence: 0.88,
      imageIndex: 1,
    },
  ],
};

function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    user_id: USER_ID,
    project_id: PROJECT_ID,
    top_front_url: "https://cdn.example.com/a.jpg",
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "pending",
    stage: "preparing",
    output_url: null,
    error: null,
    error_code: null,
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    output_mode: "single",
    product_image_urls: ["https://cdn.example.com/a.jpg"],
    batch_id: null,
    generation_note: null,
    background_preset: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: null,
    ...overrides,
  };
}

describe("createFlatLayGenerationForActor modes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProjectMock.mockResolvedValue({ id: PROJECT_ID, tool: "flat_lay" });
    detectProductsMock.mockResolvedValue(multiDetection);
    afterMock.mockImplementation(() => undefined);
    claimMock.mockResolvedValue({
      kind: "run",
      operation: { id: "op-1" },
    });
    markSucceededMock.mockResolvedValue(undefined);
  });

  it("creates one single job and schedules live processing", async () => {
    const row = baseRow();
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);

    const view = await createFlatLayGenerationForActor(
      ACTOR,
      {
        productImageUrls: ["https://cdn.example.com/one.jpg"],
        outputMode: "single",
        projectName: "Project Name",
      },
      KEY,
    );

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(attachMock).toHaveBeenCalledWith(
      row.id,
      expect.objectContaining({ outputMode: "single" }),
      USER_ID,
    );
    expect(detectProductsMock).not.toHaveBeenCalled();
    expect(saveMultiMock).not.toHaveBeenCalled();
    expect(afterMock).toHaveBeenCalledTimes(1);
    expect(markSucceededMock).toHaveBeenCalledWith(
      expect.objectContaining({ generationId: row.id }),
    );
    expect(view.outputMode).toBe("single");
  });

  it("creates one combined job with multi detection saved", async () => {
    const row = baseRow({
      output_mode: "combined",
      product_image_urls: [
        "https://cdn.example.com/a.jpg",
        "https://cdn.example.com/b.jpg",
      ],
    });
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);
    saveMultiMock.mockResolvedValue({
      ...row,
      product_category: "clothing",
      detection_json: multiDetection,
    });

    const view = await createFlatLayGenerationForActor(
      ACTOR,
      {
        productImageUrls: [
          "https://cdn.example.com/a.jpg",
          "https://cdn.example.com/b.jpg",
        ],
        outputMode: "combined",
        projectName: "Project Name",
      },
      KEY,
    );

    expect(detectProductsMock).toHaveBeenCalledTimes(1);
    expect(saveMultiMock).toHaveBeenCalledWith(row.id, multiDetection);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(afterMock).toHaveBeenCalledTimes(1);
    expect(view.outputMode).toBe("combined");
  });

  it("creates N separate jobs sharing a batch id", async () => {
    const batchId = "c23bc8cc-d878-43ec-8b1f-d7c137f9a856";
    createMock
      .mockResolvedValueOnce(baseRow({ id: "11111111-d878-43ec-8b1f-d7c137f9a856" }))
      .mockResolvedValueOnce(baseRow({ id: "22222222-d878-43ec-8b1f-d7c137f9a856" }));
    attachMock.mockImplementation(async (id: string, input: { batchId?: string }) =>
      baseRow({
        id,
        output_mode: "separate",
        batch_id: input.batchId,
        product_image_urls: ["https://cdn.example.com/x.jpg"],
      }),
    );
    saveDetectionMock.mockImplementation(async (id: string) =>
      baseRow({
        id,
        output_mode: "separate",
        batch_id: batchId,
        product_category: "clothing",
      }),
    );

    const view = await createFlatLayGenerationForActor(
      ACTOR,
      {
        productImageUrls: [
          "https://cdn.example.com/a.jpg",
          "https://cdn.example.com/b.jpg",
        ],
        outputMode: "separate",
        batchId,
        projectName: "Project Name",
      },
      KEY,
    );

    expect(createMock).toHaveBeenCalledTimes(2);
    expect(attachMock).toHaveBeenCalledTimes(2);
    expect(saveDetectionMock).toHaveBeenCalledTimes(2);
    expect(afterMock).toHaveBeenCalledTimes(2);
    expect(view.batchId).toBe(batchId);
    expect(view.outputMode).toBe("separate");
  });

  it("replays a succeeded create without scheduling again", async () => {
    const row = baseRow();
    claimMock.mockResolvedValue({
      kind: "replay",
      generationId: row.id,
      batchId: null,
    });
    getByIdMock.mockResolvedValue(row);

    const view = await createFlatLayGenerationForActor(
      ACTOR,
      {
        productImageUrls: ["https://cdn.example.com/one.jpg"],
        outputMode: "single",
        projectName: "Project Name",
      },
      KEY,
    );

    expect(createMock).not.toHaveBeenCalled();
    expect(afterMock).not.toHaveBeenCalled();
    expect(view.id).toBe(row.id);
  });
});
