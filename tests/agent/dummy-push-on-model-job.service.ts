import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  createOnModelGenerationMock,
  updateOnModelGenerationMock,
  afterMock,
  updatePayloads,
} = vi.hoisted(() => ({
  createOnModelGenerationMock: vi.fn(),
  updateOnModelGenerationMock: vi.fn(),
  afterMock: vi.fn((callback: () => unknown) => {
    void callback();
  }),
  updatePayloads: [] as Record<string, unknown>[],
}));

vi.mock("next/server", () => ({
  after: afterMock,
}));

vi.mock("@/services/on-model-generations/on-model-generation-write.service", () => ({
  createOnModelGeneration: createOnModelGenerationMock,
  updateOnModelGeneration: updateOnModelGenerationMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from() {
      return {
        update(payload: Record<string, unknown>) {
          updatePayloads.push(payload);
          return this;
        },
        eq() {
          return this;
        },
        select() {
          return this;
        },
        single() {
          return Promise.resolve({
            data: {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
              status: "processing",
            },
            error: null,
          });
        },
      };
    },
  }),
}));

import { AGENT_PUSH_DUMMY_LOOK_URL } from "@/lib/agent/push-dummy-mode";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  processDummyPushOnModelJob,
  startDummyPushOnModelJob,
} from "@/services/agent/dummy-push-on-model-job.service";

const JOB_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describe("dummy push on-model job", () => {
  beforeEach(() => {
    createOnModelGenerationMock.mockReset();
    updateOnModelGenerationMock.mockReset();
    afterMock.mockClear();
    updatePayloads.length = 0;
    createOnModelGenerationMock.mockResolvedValue({ id: JOB_ID });
    updateOnModelGenerationMock.mockResolvedValue({
      id: JOB_ID,
      status: "completed",
      output_url: AGENT_PUSH_DUMMY_LOOK_URL,
    });
  });

  it("starts a processing dummy job without live generation", async () => {
    const actor = createAgentActor("user-1");
    const job = await startDummyPushOnModelJob(actor);

    expect(createOnModelGenerationMock).toHaveBeenCalledWith("user-1");
    expect(updatePayloads[0]).toEqual(
      expect.objectContaining({
        status: "processing",
        top_front_url: AGENT_PUSH_DUMMY_LOOK_URL,
        model_ref: "amani",
      }),
    );
    expect(job).toEqual({ jobId: JOB_ID, status: "processing" });
  });

  it("completes with the existing dummy look", async () => {
    await processDummyPushOnModelJob(JOB_ID);

    expect(updateOnModelGenerationMock).toHaveBeenCalledWith(
      JOB_ID,
      expect.objectContaining({
        status: "completed",
        output_url: AGENT_PUSH_DUMMY_LOOK_URL,
      }),
    );
  });
});
