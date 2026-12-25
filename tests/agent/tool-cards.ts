import { describe, expect, it } from "vitest";
import { agentUpdateLabel } from "@/lib/agent/tool-cards";
import { agentUpdateRows } from "@/features/apps/lib/agent-task-cards";

describe("live look update labels", () => {
  it("names the model while looking and after a real match", () => {
    expect(
      agentUpdateLabel({
        name: "find_model",
        status: "running",
        input: { name: "Amani" },
      }),
    ).toBe("Looking for Amani");
    expect(
      agentUpdateLabel({
        name: "find_model",
        status: "ok",
        output: {
          outcome: "found",
          query: "Amani",
          match: { id: "amani", name: "Amani" },
          options: [],
        },
      }),
    ).toBe("Amani selected");
  });

  it("does not check off a catalog listing as a selection", () => {
    const rows = agentUpdateRows([
      {
        type: "tool",
        id: "find-catalog",
        name: "find_catalog_items",
        status: "ok",
        output: {
          outcome: "listed",
          query: null,
          match: null,
          options: [{ name: "Red Flower Shirt", type: "top" }],
        },
      },
    ]);

    expect(rows).toEqual([
      expect.objectContaining({
        label: "Looked through catalog",
        status: "note",
      }),
    ]);
  });

  it("keeps old saved model and background rows readable", () => {
    const rows = agentUpdateRows([
      {
        type: "tool",
        id: "legacy-models",
        name: "list_models_and_backgrounds",
        status: "ok",
        output: {
          models: [{ id: "amani", name: "Amani" }],
          backgrounds: [{ id: "ivory", label: "Ivory" }],
        },
      },
      {
        type: "tool",
        id: "legacy-start",
        name: "start_on_model_generation",
        status: "ok",
        input: {
          modelId: "amani",
          backgroundId: "ivory",
          topItemId: "cat_linen_shirt",
        },
      },
    ]);

    expect(rows.map((row) => row.label)).toEqual([
      "Amani selected",
      "Ivory selected",
      "On-model image generated",
    ]);
  });
});
