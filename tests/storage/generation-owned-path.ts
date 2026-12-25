import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  generationOwnedStoragePath,
  isCatalogStoragePath,
} from "@/services/storage/generation-storage.service";

const CATALOG_URL =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/camo-pants.webp";
const OUTPUT_URL =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/look-1/output.webp";
const UPLOAD_URL =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/uploads/garment.jpg";

describe("generation owned storage paths", () => {
  it("treats catalog files as Catalog-owned", () => {
    expect(isCatalogStoragePath("user-1/catalog/camo-pants.webp")).toBe(true);
    expect(isCatalogStoragePath("user-1/look-1/output.webp")).toBe(false);
    expect(isCatalogStoragePath("user-1/uploads/garment.jpg")).toBe(false);
  });

  it("keeps catalog photos out of look delete paths", () => {
    expect(generationOwnedStoragePath(CATALOG_URL)).toBeNull();
    expect(generationOwnedStoragePath(OUTPUT_URL)).toBe(
      "user-1/look-1/output.webp",
    );
    expect(generationOwnedStoragePath(UPLOAD_URL)).toBe(
      "user-1/uploads/garment.jpg",
    );
    expect(generationOwnedStoragePath("/models/Ayo.png")).toBeNull();
  });
});
