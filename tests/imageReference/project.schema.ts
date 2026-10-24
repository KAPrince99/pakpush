import { describe, expect, it } from "vitest";
import {
  createProjectInputSchema,
  updateProjectNameInputSchema,
} from "@/schemas/projects/project.schema";

const PROJECT_ID = "823bc8cc-d878-43ec-8b1f-d7c137f9a856";

describe("createProjectInputSchema", () => {
  it("accepts an Image Reference project name", () => {
    const parsed = createProjectInputSchema.safeParse({
      tool: "image_reference",
      name: "Look 1",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe("Look 1");
    }
  });

  it("trims the name and rejects a blank or unknown tool", () => {
    const trimmed = createProjectInputSchema.safeParse({
      tool: "image_reference",
      name: "  Look 1  ",
    });
    const blank = createProjectInputSchema.safeParse({
      tool: "image_reference",
      name: "   ",
    });
    const tool = createProjectInputSchema.safeParse({
      tool: "studio",
      name: "Look 1",
    });

    expect(trimmed.success).toBe(true);
    if (trimmed.success) {
      expect(trimmed.data.name).toBe("Look 1");
    }
    expect(blank.success).toBe(false);
    expect(tool.success).toBe(false);
  });
});

describe("updateProjectNameInputSchema", () => {
  it("accepts a rename on an existing project", () => {
    const parsed = updateProjectNameInputSchema.safeParse({
      projectId: PROJECT_ID,
      name: "Summer look",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a missing id or blank name", () => {
    const missingId = updateProjectNameInputSchema.safeParse({
      name: "Summer look",
    });
    const blank = updateProjectNameInputSchema.safeParse({
      projectId: PROJECT_ID,
      name: "",
    });

    expect(missingId.success).toBe(false);
    expect(blank.success).toBe(false);
  });
});
