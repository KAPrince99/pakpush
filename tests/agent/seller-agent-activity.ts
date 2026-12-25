import { describe, expect, it } from "vitest";
import {
  activityLinesOnToolEnd,
  activityLinesOnToolStart,
} from "@/services/agent/seller-agent-activity";

describe("seller agent activity copy", () => {
  it("uses the named catalog lookup lines", () => {
    expect(
      activityLinesOnToolStart("find_catalog_items", { name: "linen shirt" }),
    ).toEqual(["Looking for linen shirt"]);
    expect(
      activityLinesOnToolEnd(
        "find_catalog_items",
        JSON.stringify({
          ok: true,
          data: {
            outcome: "found",
            query: "linen shirt",
            match: { id: "cat_linen_shirt", name: "Linen shirt" },
            options: [],
          },
        }),
      ),
    ).toEqual(["Linen shirt selected"]);
  });

  it("uses the named model lookup lines", () => {
    expect(activityLinesOnToolStart("find_model", { name: "Amani" })).toEqual([
      "Looking for Amani",
    ]);
    expect(
      activityLinesOnToolEnd(
        "find_model",
        JSON.stringify({
          ok: true,
          data: {
            outcome: "found",
            query: "Amani",
            match: { id: "amani", name: "Amani" },
            options: [],
          },
        }),
      ),
    ).toEqual(["Amani selected"]);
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
