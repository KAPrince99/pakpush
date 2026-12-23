import { describe, expect, it } from "vitest";
import {
  activityLinesOnToolEnd,
  activityLinesOnToolStart,
} from "@/services/agent/seller-agent-activity";

describe("seller agent activity copy", () => {
  it("uses English lines for catalog lookup", () => {
    expect(activityLinesOnToolStart("list_catalog_items")).toEqual([
      "Looking for images in the catalog",
    ]);
    expect(activityLinesOnToolEnd("list_catalog_items", "{}")).toEqual([
      "Found the catalog images",
    ]);
  });

  it("uses English lines for the model and background lookup", () => {
    expect(activityLinesOnToolStart("list_models_and_backgrounds")).toEqual([
      "Looking for the model",
    ]);
    expect(activityLinesOnToolEnd("list_models_and_backgrounds", "{}")).toEqual([
      "Found the model",
      "Looking for a background",
      "Found the background",
    ]);
  });

  it("keeps creating the on-model image while the job is running", () => {
    expect(
      activityLinesOnToolEnd(
        "get_generation_status",
        JSON.stringify({ ok: true, data: { status: "processing" } }),
      ),
    ).toEqual(["Creating the on-model image"]);
    expect(
      activityLinesOnToolEnd(
        "get_generation_status",
        JSON.stringify({ ok: true, data: { status: "completed" } }),
      ),
    ).toEqual(["On-model image created"]);
  });
});
