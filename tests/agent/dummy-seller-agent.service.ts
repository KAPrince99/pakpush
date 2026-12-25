import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  startDummyPushOnModelJobMock,
  scheduleDummyPushOnModelJobMock,
  savePrepareContentDraftForActorMock,
  createAnthropicClientMock,
} = vi.hoisted(() => ({
  startDummyPushOnModelJobMock: vi.fn(),
  scheduleDummyPushOnModelJobMock: vi.fn(),
  savePrepareContentDraftForActorMock: vi.fn(),
  createAnthropicClientMock: vi.fn(),
}));

vi.mock("@/services/agent/dummy-push-on-model-job.service", () => ({
  startDummyPushOnModelJob: startDummyPushOnModelJobMock,
  scheduleDummyPushOnModelJob: scheduleDummyPushOnModelJobMock,
}));

vi.mock("@/services/buffer", () => ({
  savePrepareContentDraftForActor: savePrepareContentDraftForActorMock,
}));

vi.mock("@/lib/ai/agent/anthropic", () => ({
  createAnthropicClient: createAnthropicClientMock,
  getAnthropicModel: vi.fn(),
}));

import {
  AGENT_PUSH_DUMMY_CAPTION,
  AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL,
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
const DRAFT_ID = "11111111-1111-4111-8111-111111111111";

function sampleDraft() {
  return {
    id: DRAFT_ID,
    userId: "22222222-2222-4222-8222-222222222222",
    status: "draft" as const,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    selectedChannelIds: ["ch_instagram", "ch_facebook"],
    editSeparately: false,
    channels: {
      ch_instagram: {
        imageUrls: [AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL],
        caption: AGENT_PUSH_DUMMY_CAPTION,
        format: "post" as const,
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now" as const,
        scheduledAt: "",
      },
      ch_facebook: {
        imageUrls: [AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL],
        caption: AGENT_PUSH_DUMMY_CAPTION,
        format: "post" as const,
        music: false,
        firstComment: "",
        collaborators: "",
        mode: "now" as const,
        scheduledAt: "",
      },
    },
    productId: null,
  };
}

describe("dummy seller agent", () => {
  beforeEach(() => {
    startDummyPushOnModelJobMock.mockReset();
    scheduleDummyPushOnModelJobMock.mockReset();
    savePrepareContentDraftForActorMock.mockReset();
    createAnthropicClientMock.mockReset();
    startDummyPushOnModelJobMock.mockResolvedValue({
      jobId: JOB_ID,
      status: "processing",
    });
    savePrepareContentDraftForActorMock.mockResolvedValue(sampleDraft());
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

  it("saves a canned HTTPS draft without calling Claude or Buffer publish", async () => {
    const actor = createAgentActor("user-1");
    const statuses: string[] = [];
    const tools: { name: string; status: string }[] = [];

    const result = await runDummySellerAgentContinue(actor, {
      onActivity: (text) => {
        statuses.push(text);
      },
      onTool: (part) => {
        tools.push({ name: part.name, status: part.status });
      },
    });

    expect(createAnthropicClientMock).not.toHaveBeenCalled();
    expect(isPublicImageUrl(AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL)).toBe(true);
    expect(savePrepareContentDraftForActorMock).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        selectedChannelIds: ["ch_instagram", "ch_facebook"],
        channels: expect.objectContaining({
          ch_instagram: expect.objectContaining({
            imageUrls: [AGENT_PUSH_DUMMY_DRAFT_IMAGE_URL],
            caption: AGENT_PUSH_DUMMY_CAPTION,
          }),
        }),
      }),
    );
    expect(statuses).toEqual([
      "On-model image created",
      "Writing caption",
      "Caption written",
      "Preparing the draft",
    ]);
    expect(tools).toEqual([
      { name: "get_generation_status", status: "ok" },
      { name: "generate_caption", status: "running" },
      { name: "generate_caption", status: "ok" },
      { name: "prepare_post_draft", status: "running" },
      { name: "prepare_post_draft", status: "ok" },
    ]);
    expect(DUMMY_PUSH_CONTINUE_REPLY).toBe(SELLER_AGENT_REPLIES.draftReady);
    expect(result.reply).toBe(SELLER_AGENT_REPLIES.draftReady);
    expect(result.draftId).toBe(DRAFT_ID);
  });
});
