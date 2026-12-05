import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  attachMock,
  createMock,
  createProjectMock,
  enqueueMock,
  claimMock,
  markSucceededMock,
  getByIdMock,
  getProcessingMock,
  markQueuedMock,
} = vi.hoisted(() => ({
  attachMock: vi.fn(),
  createMock: vi.fn(),
  createProjectMock: vi.fn(),
  enqueueMock: vi.fn(),
  claimMock: vi.fn(),
  markSucceededMock: vi.fn(),
  getByIdMock: vi.fn(),
  getProcessingMock: vi.fn(),
  markQueuedMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/generations/mode", () => ({
  getGenerationMode: () => "live",
}));

vi.mock("@/services/on-model-generations/on-model-generation-write.service", () => ({
  attachOnModelGenerationAssets: attachMock,
  createOnModelGeneration: createMock,
  markOnModelGenerationFailed: vi.fn(),
  markOnModelGenerationQueued: markQueuedMock,
}));

vi.mock("@/services/on-model-generations/on-model-generation-read.service", () => ({
  getOnModelGenerationById: getByIdMock,
  getProcessingOnModelGeneration: getProcessingMock,
}));

vi.mock("@/services/on-model-generations/dummy-on-model-generation.service", () => ({
  processDummyOnModelGeneration: vi.fn(),
}));

vi.mock("@/services/on-model-generations/enqueue-on-model-generation", () => ({
  enqueueOnModelGeneration: enqueueMock,
}));

vi.mock("@/services/on-model-generations/on-model-operations.service", () => ({
  claimOnModelOperation: claimMock,
  fingerprintOnModelCreateInput: vi.fn(() => "fp"),
  markOnModelOperationSucceeded: markSucceededMock,
  markOnModelOperationFailed: vi.fn(),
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
    tool: "on_model",
    amountReserved: 2,
    amountSettled: 0,
    billingPlan: "free",
    availableBalance: 48,
    alreadyReserved: false,
  }),
}));

import { createOnModelGenerationForActor } from "@/services/on-model-generations/create-on-model-generation.service";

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
    model_image_url: "https://cdn.example.com/model.jpg",
    top_front_url: "https://cdn.example.com/top.jpg",
    bottom_front_url: "https://cdn.example.com/bottom.jpg",
    top_back_url: null,
    bottom_back_url: null,
    status: "pending",
    stage: "queued",
    output_choice: "front",
    output_url: null,
    output_back_url: null,
    error: null,
    error_code: null,
    generation_note: null,
    background_preset: null,
    background_scene_id: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: null,
    claimed_at: null,
    claimed_by: null,
    ...overrides,
  };
}

const createInput = {
  modelSource: "preset" as const,
  modelRef: "amani",
  modelImageUrl: "https://cdn.example.com/model.jpg",
  topFrontUrl: "https://cdn.example.com/top.jpg",
  bottomFrontUrl: "https://cdn.example.com/bottom.jpg",
  projectName: "Look 1",
  outputChoice: "front" as const,
};

describe("createOnModelGenerationForActor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProcessingMock.mockResolvedValue(null);
    createProjectMock.mockResolvedValue({ id: PROJECT_ID, tool: "on_model" });
    claimMock.mockResolvedValue({
      kind: "run",
      operation: { id: "op-1" },
    });
    markSucceededMock.mockResolvedValue(undefined);
    enqueueMock.mockResolvedValue(undefined);
  });

  it("creates, attaches, queues, and enqueues", async () => {
    const row = baseRow();
    createMock.mockResolvedValue(row);
    attachMock.mockResolvedValue(row);
    markQueuedMock.mockResolvedValue(row);

    const view = await createOnModelGenerationForActor(ACTOR, createInput, KEY);

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(attachMock).toHaveBeenCalledWith(
      row.id,
      expect.objectContaining({
        modelSource: "preset",
        modelRef: "amani",
        topFrontUrl: "https://cdn.example.com/top.jpg",
      }),
      USER_ID,
    );
    expect(enqueueMock).toHaveBeenCalledTimes(1);
    expect(markSucceededMock).toHaveBeenCalledWith(
      expect.objectContaining({ generationId: row.id }),
    );
    expect(view.id).toBe(row.id);
  });

  it("replays a succeeded create without enqueueing again", async () => {
    const row = baseRow();
    claimMock.mockResolvedValue({
      kind: "replay",
      generationId: row.id,
    });
    getByIdMock.mockResolvedValue(row);

    const view = await createOnModelGenerationForActor(ACTOR, createInput, KEY);

    expect(createMock).not.toHaveBeenCalled();
    expect(enqueueMock).not.toHaveBeenCalled();
    expect(view.id).toBe(row.id);
  });
});
