import { describe, expect, it } from "vitest";
import { sellerAgentSystemPrompt } from "@/services/agent/seller-agent-prompt";

const JOB_ID = "421494f5-5626-4ad1-a277-8a92074f1dd2";

describe("seller agent prompt", () => {
  it("tells the agent to start a new job after a failed look", () => {
    const prompt = sellerAgentSystemPrompt(JOB_ID, "failed");

    expect(prompt).toContain(`failed On-Model job ID ${JOB_ID}`);
    expect(prompt).toContain("Do not reuse that job ID");
    expect(prompt).toContain("start a new On-Model job");
  });

  it("tells the agent to reuse a job that is still processing", () => {
    const prompt = sellerAgentSystemPrompt(JOB_ID, "processing");

    expect(prompt).toContain(`Reuse that job ID`);
    expect(prompt).toContain(JOB_ID);
    expect(prompt).toContain(
      "Do not write a caption, list posting channels, or prepare a draft unless the seller asks for a caption, a post, or a draft.",
    );
  });

  it("tells the agent to find the model and background separately", () => {
    const prompt = sellerAgentSystemPrompt(null);

    expect(prompt).toContain(
      "find_model, find_background, and find_catalog_items are separate",
    );
    expect(prompt).toContain(
      "If the seller names no background, do not call find_background",
    );
    expect(prompt).toContain(
      'For "Dress Amani", find Amani, then ask only: What clothes do you want Amani to wear?',
    );
    expect(prompt).toContain("Do not reprint the catalog, model, or background list");
  });

  it("does not tell the agent to caption a completed look unless asked", () => {
    const prompt = sellerAgentSystemPrompt(JOB_ID, "completed");

    expect(prompt).toContain(
      "If the seller only asks for a look, stop after the image is started or ready.",
    );
    expect(prompt).toContain(
      "call generate_caption, and stop.",
    );
    expect(prompt).not.toContain(
      "If you are finishing that same look, write one shared caption and prepare the draft.",
    );
  });

  it("includes the finished-look record when a completed look is attached", () => {
    const prompt = sellerAgentSystemPrompt(JOB_ID, "completed", {
      jobId: JOB_ID,
      status: "completed",
      model: { ref: "diego", name: "Diego" },
      garments: {
        top: { name: "Red Nike jacket" },
        bottom: { name: "Sea blue Jeans" },
      },
    });

    expect(prompt).toContain("## Current Conversation's Finished Look");
    expect(prompt).toContain("Model: Diego");
    expect(prompt).toContain("Top: Red Nike jacket");
    expect(prompt).toContain("Bottom: Sea blue Jeans");
    expect(prompt).toContain("Image: Ready");
    expect(prompt).toContain(
      "If the seller requests a different look, follow the normal generation workflow.",
    );
    expect(prompt).toContain(
      "If the seller asks for a caption, a post, or a draft, call generate_caption with this job ID and stop.",
    );
    expect(prompt).toContain(
      "When the seller asks for a caption, a post, or a draft, call generate_caption and stop.",
    );
    expect(prompt).toContain(
      "Do not start another On-Model generation simply because the seller asks for a caption.",
    );
    expect(prompt).toContain("Do not call list_channels.");
    expect(prompt).toContain("Do not call prepare_post_draft.");
  });

  it("writes Unknown for a garment that could not be identified", () => {
    const prompt = sellerAgentSystemPrompt(JOB_ID, "completed", {
      jobId: JOB_ID,
      status: "completed",
      model: { ref: "diego", name: "Diego" },
      garments: {
        top: null,
        bottom: { name: "Sea blue Jeans" },
      },
    });

    expect(prompt).toContain("Top: Unknown");
    expect(prompt).toContain("Bottom: Sea blue Jeans");
  });

  it("does not add a finished-look section when none exists", () => {
    const prompt = sellerAgentSystemPrompt(null);

    expect(prompt).not.toContain("## Current Conversation's Finished Look");
    expect(prompt).not.toContain("null");
  });

  it("tells later messages to keep each look and caption on its own job", () => {
    const prompt = sellerAgentSystemPrompt(null);

    expect(prompt).toContain("## Conversation State");
    expect(prompt).toContain("Treat completed looks as completed.");
    expect(prompt).toContain(
      "Use the existing caption when discussing or modifying that caption.",
    );
    expect(prompt).toContain(
      "If the seller asks to change a caption, such as making it shorter, produce a revised caption. Do not start another image generation.",
    );
    expect(prompt).toContain(
      "Never associate an older caption with a newer look.",
    );
    expect(prompt).toContain(
      "The post sheet opens only when the seller clicks its link.",
    );
  });
});
