import { beforeEach, describe, expect, it, vi } from "vitest";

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
}));

vi.mock("server-only", () => ({}));

vi.mock("next/server", () => ({
  after: afterMock,
}));

vi.mock("@/lib/generations/mode", () => ({
  getGenerationMode: () => "live",
}));

vi.mock(
  "@/services/image-reference-generations/image-reference-generation-write.service",
  () => ({
    attachImageReferenceGenerationAssets: attachMock,
    createImageReferenceGeneration: createMock,
    markImageReferenceGenerationFailed: vi.fn(),
    markImageReferenceGenerationGenerating: markGeneratingMock,
  }),
);

vi.mock(
  "@/services/image-reference-generations/image-reference-generation-read.service",
  () => ({
    getImageReferenceGenerationById: getByIdMock,
  }),
);

vi.mock(
  "@/services/image-reference-generations/dummy-image-reference-generation.service",
  () => ({
    processDummyImageReferenceGeneration: processDummyMock,
  }),
);

vi.mock(
  "@/services/image-reference-generations/live-image-reference-generation.service",
  () => ({
    processLiveImageReferenceGeneration: vi.fn(),
  }),
);

vi.mock(
  "@/services/image-reference-generations/image-reference-operations.service",
  () => ({
    claimImageReferenceOperation: claimMock,
    fingerprintImageReferenceCreateInput: vi.fn(() => "fp"),
    markImageReferenceOperationSucceeded: markSucceededMock,
    markImageReferenceOperationFailed: vi.fn(),
  }),
);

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
    tool: "image_reference",
    amountReserved: 3,
    amountSettled: 0,
    billingPlan: "free",
    availableBalance: 47,
    alreadyReserved: false,
  }),
}));

import { createImageReferenceGenerationForActor } from "@/services/image-reference-generations/create-image-reference-generation.service";

const USER_ID = "a23bc8cc-d878-43ec-8b1f-d7c137f9a856";
const PROJECT_ID = "923bc8cc-d878-43ec-8b1f-d7c137f9a856";
const ACTOR = { userId: USER_ID, kind: "user" as const, source: "ui" as const };
const KEY = "11111111-1111-4111-8111-111111111111";

function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    user_id: USER_ID,
    project_id: PROJECT_ID,
    reference_image_url: "https://cdn.example.com/ref.jpg",
    model_source: null,
    model_ref: null,
    model_image_url: null,
    top_front_url: "https://cdn.example.com/top.jpg",
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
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
  referenceImageUrl: "https://cdn.example.com/ref.jpg",
  modelSource: "none" as const,
  topFrontUrl: "https://cdn.example.com/top.jpg",
  projectName: "Look 1",
};

describe("createImageReferenceGenerationForActor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProjectMock.mockResolvedValue({
      id: PROJECT_ID,
      tool: "image_reference",
    });
    claimMock.mockResolvedValue({
      kind: "run",
      operation: { id: "op-1" },
    });
    markSucceededMock.mockResolvedValue(undefined);
    afterMock.mockImplementation(() => undefined);
  });

  it("creates, attaches, marks generating, and schedules live processing", async () => {
    const row = baseRow();
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);
    markGeneratingMock.mockResolvedValue(row);

    const view = await createImageReferenceGenerationForActor(
      ACTOR,
      createInput,
      KEY,
    );

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(attachMock).toHaveBeenCalledWith(
      row.id,
      expect.objectContaining({
        referenceImageUrl: "https://cdn.example.com/ref.jpg",
        topFrontUrl: "https://cdn.example.com/top.jpg",
      }),
      USER_ID,
    );
    expect(afterMock).toHaveBeenCalledTimes(1);
    expect(markSucceededMock).toHaveBeenCalledWith(
      expect.objectContaining({ generationId: row.id }),
    );
    expect(view.id).toBe(row.id);
  });

  it("replays a succeeded create without scheduling again", async () => {
    const row = baseRow();
    claimMock.mockResolvedValue({
      kind: "replay",
      generationId: row.id,
    });
    getByIdMock.mockResolvedValue(row);

    const view = await createImageReferenceGenerationForActor(
      ACTOR,
      createInput,
      KEY,
    );

    expect(createMock).not.toHaveBeenCalled();
    expect(afterMock).not.toHaveBeenCalled();
    expect(view.id).toBe(row.id);
  });
});
