import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

const hookFiles = [
  "hooks/catalog/use-create-catalog-item.ts",
  "hooks/catalog/use-update-catalog-item.ts",
  "hooks/catalog/use-delete-catalog-item.ts",
  "hooks/catalog/use-catalog-items.ts",
  "hooks/user-models/use-add-user-model-from-generation.ts",
  "hooks/user-models/use-user-models.ts",
  "hooks/user-models/use-delete-user-model.ts",
];

describe("catalog and user-model hooks", () => {
  it("do not import removed Server Actions", () => {
    for (const relativePath of hookFiles) {
      const source = readFileSync(join(root, relativePath), "utf8");
      expect(source).not.toMatch(/@\/actions\/catalog/);
      expect(source).not.toMatch(/@\/actions\/user-models/);
      expect(source).toMatch(/fetch\(/);
    }
  });
});
