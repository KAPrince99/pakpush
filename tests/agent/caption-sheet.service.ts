import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  getAgentConversationForActorMock,
  getOnModelGenerationForActorMock,
} = vi.hoisted(() => ({
  getAgentConversationForActorMock: vi.fn(),
  getOnModelGenerationForActorMock: vi.fn(),
}));

vi.mock("@/services/agent/agent-conversation.service", () => ({
  getAgentConversationForActor: getAgentConversationForActorMock,
}));

vi.mock(
  "@/services/on-model-generations/on-model-generation-read.service",
  () => ({
    getOnModelGenerationForActor: getOnModelGenerationForActorMock,
  }),
);

import { AppError } from "@/lib/errors";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import { getAgentCaptionSheetForActor } from "@/services/agent/agent-caption-sheet.service";

const CONVERSATION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const TOOL_ID = "generate-caption-1";
const JOB_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const IMAGE = "https://cdn.example.com/live-look.jpg";
const CAPTION = "A red Nike jacket with sea blue jeans.";

describe("agent caption sheet", () => {
  const actor = createAgentActor("user-1");

  beforeEach(() => {
    getAgentConversationForActorMock.mockReset();
    getOnModelGenerationForActorMock.mockReset();
    getAgentConversationForActorMock.mockResolvedValue({
      id: CONVERSATION_ID,
      messages: [
        {
          id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          role: "assistant",
          content: "Caption written",
          createdAt: "2026-12-25T12:00:00.000Z",
          parts: [
            {
              type: "tool",
              id: TOOL_ID,
              name: "generate_caption",
              status: "ok",
              output: {
                jobId: JOB_ID,
                caption: CAPTION,
                imageUrl: IMAGE,
              },
            },
          ],
        },
      ],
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
  });

  it("returns the stored caption and the owned look image", async () => {
    await expect(
      getAgentCaptionSheetForActor(actor, CONVERSATION_ID, TOOL_ID),
    ).resolves.toEqual({
      jobId: JOB_ID,
      caption: CAPTION,
      imageUrl: IMAGE,
    });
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
