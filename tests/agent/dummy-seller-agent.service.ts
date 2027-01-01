import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  startDummyPushOnModelJobMock,
  scheduleDummyPushOnModelJobMock,
  createAnthropicClientMock,
} = vi.hoisted(() => ({
  startDummyPushOnModelJobMock: vi.fn(),
  scheduleDummyPushOnModelJobMock: vi.fn(),
  createAnthropicClientMock: vi.fn(),
}));

vi.mock("@/services/agent/dummy-push-on-model-job.service", () => ({
  startDummyPushOnModelJob: startDummyPushOnModelJobMock,
  scheduleDummyPushOnModelJob: scheduleDummyPushOnModelJobMock,
}));

vi.mock("@/lib/ai/agent/anthropic", () => ({
  createAnthropicClient: createAnthropicClientMock,
  getAnthropicModel: vi.fn(),
}));

import {
  AGENT_PUSH_DUMMY_CAPTION,
  AGENT_PUSH_DUMMY_LOOK_URL,
} from "@/lib/agent/push-dummy-mode";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import { createUiActor } from "@/services/actors/create-ui-actor";
import {
  DUMMY_PUSH_CONTINUE_REPLY,
  DUMMY_PUSH_SEND_REPLY,
  runDummySellerAgentContinue,
  runDummySellerAgentSend,
} from "@/services/agent/dummy-seller-agent.service";
import { SELLER_AGENT_REPLIES } from "@/services/agent/seller-agent-replies";

const JOB_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describe("dummy seller agent", () => {
  beforeEach(() => {
    startDummyPushOnModelJobMock.mockReset();
    scheduleDummyPushOnModelJobMock.mockReset();
    createAnthropicClientMock.mockReset();
    startDummyPushOnModelJobMock.mockResolvedValue({
      jobId: JOB_ID,
      status: "processing",
    });
  });

  it("rejects a UI actor", async () => {
    await expect(
      runDummySellerAgentSend(createUiActor("user-1")),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("emits the current status lines and starts a dummy job without Claude", async () => {
    const actor = createAgentActor("user-1");
    const statuses: string[] = [];
    const jobs: string[] = [];
    const tools: { name: string; status: string }[] = [];

    const result = await runDummySellerAgentSend(actor, {
      onActivity: (text) => {
        statuses.push(text);
      },
      onJob: (jobId) => {
        jobs.push(jobId);
      },
      onTool: (part) => {
        tools.push({ name: part.name, status: part.status });
      },
    });

    expect(createAnthropicClientMock).not.toHaveBeenCalled();
    expect(statuses).toEqual([
      "Looking for linen shirt",
      "Linen shirt selected",
      "Looking for Amani",
      "Amani selected",
      "Creating the on-model image",
    ]);
    expect(tools).toEqual([
      { name: "find_catalog_items", status: "running" },
      { name: "find_catalog_items", status: "ok" },
      { name: "find_model", status: "running" },
      { name: "find_model", status: "ok" },
      { name: "start_on_model_generation", status: "running" },
      { name: "start_on_model_generation", status: "ok" },
      { name: "get_generation_status", status: "running" },
    ]);
    expect(jobs).toEqual([JOB_ID]);
    expect(scheduleDummyPushOnModelJobMock).toHaveBeenCalledWith(JOB_ID);
    expect(DUMMY_PUSH_SEND_REPLY).toBe(SELLER_AGENT_REPLIES.onModelProcessing);
    expect(result).toEqual({
      reply: SELLER_AGENT_REPLIES.onModelProcessing,
      draftId: null,
      draft: null,
    });
  });

  it("writes a caption and stops without saving a draft", async () => {
    const actor = createAgentActor("user-1");
    const statuses: string[] = [];
    const tools: { name: string; status: string; output?: unknown }[] = [];

    const result = await runDummySellerAgentContinue(actor, JOB_ID, {
      onActivity: (text) => {
        statuses.push(text);
      },
      onTool: (part) => {
        tools.push({
          name: part.name,
          status: part.status,
          output: part.output,
        });
      },
    });

    expect(createAnthropicClientMock).not.toHaveBeenCalled();
    expect(isPublicImageUrl(AGENT_PUSH_DUMMY_LOOK_URL)).toBe(true);
    expect(statuses).toEqual([
      "On-model image created",
      "Writing caption",
      "Caption written",
    ]);
    expect(tools).toEqual([
      {
        name: "get_generation_status",
        status: "ok",
        output: {
          status: "completed",
          outputUrl: AGENT_PUSH_DUMMY_LOOK_URL,
        },
      },
      {
        name: "generate_caption",
        status: "running",
        output: undefined,
      },
      {
        name: "generate_caption",
        status: "ok",
        output: {
          jobId: JOB_ID,
          caption: AGENT_PUSH_DUMMY_CAPTION,
          imageUrl: AGENT_PUSH_DUMMY_LOOK_URL,
          sharedAcrossChannels: true,
        },
      },
    ]);
    expect(DUMMY_PUSH_CONTINUE_REPLY).toBe(SELLER_AGENT_REPLIES.captionWritten);
    expect(result).toEqual({
      reply: SELLER_AGENT_REPLIES.captionWritten,
      draftId: null,
      draft: null,
    });
  });
});
