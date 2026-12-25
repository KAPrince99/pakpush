import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  getAgentConversationForActorMock,
  getOnModelGenerationForActorMock,
  readPrepareContentDraftForActorMock,
  setAgentCaptionToolDraftIdForActorMock,
} = vi.hoisted(() => ({
  getAgentConversationForActorMock: vi.fn(),
  getOnModelGenerationForActorMock: vi.fn(),
  readPrepareContentDraftForActorMock: vi.fn(),
  setAgentCaptionToolDraftIdForActorMock: vi.fn(),
}));

vi.mock("@/services/agent/agent-conversation.service", () => ({
  getAgentConversationForActor: getAgentConversationForActorMock,
  setAgentCaptionToolDraftIdForActor: setAgentCaptionToolDraftIdForActorMock,
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

vi.mock("@/services/buffer", () => ({
  readPrepareContentDraftForActor: readPrepareContentDraftForActorMock,
}));

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import {
  getAgentCaptionSheetForActor,
  setAgentCaptionSheetDraftForActor,
} from "@/services/agent/agent-caption-sheet.service";

const CONVERSATION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const TOOL_ID = "generate-caption-1";
const OTHER_TOOL_ID = "generate-caption-2";
const JOB_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const DRAFT_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_DRAFT_ID = "33333333-3333-4333-8333-333333333333";
const IMAGE = "https://cdn.example.com/live-look.jpg";
const CAPTION = "A red Nike jacket with sea blue jeans.";

function savedDraft(id = DRAFT_ID) {
  return {
    id,
    userId: "22222222-2222-4222-8222-222222222222",
    status: "draft" as const,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    selectedChannelIds: ["channel-1"],
    editSeparately: false,
    channels: {
      "channel-1": {
        imageUrls: [IMAGE],
        caption: "Saved linen look",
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

function captionMessage(toolId: string, draftId?: string) {
  return {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    role: "assistant" as const,
    content: "Caption written",
    createdAt: "2026-12-25T12:00:00.000Z",
    parts: [
      {
        type: "tool" as const,
        id: toolId,
        name: "generate_caption" as const,
        status: "ok" as const,
        output: {
          jobId: JOB_ID,
          caption: CAPTION,
          imageUrl: IMAGE,
          ...(draftId ? { draftId } : {}),
        },
      },
    ],
  };
}

describe("agent caption sheet", () => {
  const actor = createAgentActor("user-1");

  beforeEach(() => {
    getAgentConversationForActorMock.mockReset();
    getOnModelGenerationForActorMock.mockReset();
    readPrepareContentDraftForActorMock.mockReset();
    setAgentCaptionToolDraftIdForActorMock.mockReset();
    getAgentConversationForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      messages: [captionMessage(TOOL_ID)],
    });
    getOnModelGenerationForActorMock.mockResolvedValue({
      id: JOB_ID,
      status: "completed",
      output_url: IMAGE,
      output_back_url: null,
      error: null,
      error_code: null,
      stage: "saving",
      output_choice: "front",
      model_source: "preset",
      model_ref: "diego",
      model_image_url: "/models/Diego.png",
      top_front_url: null,
      top_back_url: null,
      bottom_front_url: null,
      bottom_back_url: null,
      project_id: "project-1",
    });
    setAgentCaptionToolDraftIdForActorMock.mockResolvedValue(undefined);
  });

  it("returns the stored caption and the owned look image", async () => {
    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).resolves.toEqual({
      jobId: JOB_ID,
      caption: CAPTION,
      imageUrl: IMAGE,
      draft: null,
    });
  });

  it("returns the saved draft for that caption", async () => {
    getAgentConversationForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      messages: [captionMessage(TOOL_ID, DRAFT_ID)],
    });
    readPrepareContentDraftForActorMock.mockResolvedValue(savedDraft());

    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).resolves.toEqual({
      jobId: JOB_ID,
      caption: CAPTION,
      imageUrl: IMAGE,
      draft: savedDraft(),
    });
    expect(readPrepareContentDraftForActorMock).toHaveBeenCalledWith(
      actor,
      DRAFT_ID,
    );
  });

  it("falls back to the original caption when the saved draft is gone", async () => {
    getAgentConversationForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      messages: [captionMessage(TOOL_ID, DRAFT_ID)],
    });
    readPrepareContentDraftForActorMock.mockRejectedValue(
      AppError.validation("That draft is no longer available."),
    );

    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).resolves.toEqual({
      jobId: JOB_ID,
      caption: CAPTION,
      imageUrl: IMAGE,
      draft: null,
    });
  });

  it("keeps two captions' drafts separate", async () => {
    getAgentConversationForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      messages: [
        captionMessage(TOOL_ID, DRAFT_ID),
        {
          ...captionMessage(OTHER_TOOL_ID, OTHER_DRAFT_ID),
          id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        },
      ],
    });
    readPrepareContentDraftForActorMock.mockImplementation(
      async (_actor: unknown, draftId: string) => savedDraft(draftId),
    );

    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).resolves.toMatchObject({ draft: { id: DRAFT_ID } });
    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, OTHER_TOOL_ID),
    ).resolves.toMatchObject({ draft: { id: OTHER_DRAFT_ID } });
  });

  it("saves the draft id on that caption after a successful save", async () => {
    readPrepareContentDraftForActorMock.mockResolvedValue(savedDraft());
    getAgentConversationForActorMock
      .mockResolvedValueOnce({
        id: CONVERSATION_ID,
        messages: [captionMessage(TOOL_ID)],
      })
      .mockResolvedValueOnce({
        id: CONVERSATION_ID,
        messages: [captionMessage(TOOL_ID, DRAFT_ID)],
      });

    await expect(
      setAgentCaptionSheetDraftForActor(
        actor,
        CONVERSATION_ID,
        TOOL_ID,
        DRAFT_ID,
      ),
    ).resolves.toMatchObject({ draft: { id: DRAFT_ID } });
    expect(setAgentCaptionToolDraftIdForActorMock).toHaveBeenCalledWith(
      actor,
      CONVERSATION_ID,
      TOOL_ID,
      DRAFT_ID,
    );
  });

  it("rejects a draft that does not belong to this seller", async () => {
    readPrepareContentDraftForActorMock.mockRejectedValue(
      AppError.validation("That draft is no longer available."),
    );

    await expect(
      setAgentCaptionSheetDraftForActor(
        actor,
        CONVERSATION_ID,
        TOOL_ID,
        DRAFT_ID,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(setAgentCaptionToolDraftIdForActorMock).not.toHaveBeenCalled();
  });

  it("rejects a caption tool that is not on this chat", async () => {
    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, "missing-tool"),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a look that belongs to another seller", async () => {
    getOnModelGenerationForActorMock.mockRejectedValue(
      AppError.notFound("Generation not found."),
    );

    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
