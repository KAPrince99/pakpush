import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const tables = vi.hoisted(() => {
  const rows: Record<string, unknown>[] = [];

  function reset() {
    rows.length = 0;
  }

  function createAdminSupabaseClient() {
    return {
      from(table: "user_brand_settings") {
        if (table !== "user_brand_settings") {
          throw new Error(`Unexpected table ${table}`);
        }

        const filters: { column: string; value: unknown }[] = [];
        let upsertPayload: Record<string, unknown> | null = null;

        const builder = {
          select() {
            return builder;
          },
          eq(column: string, value: unknown) {
            filters.push({ column, value });
            return builder;
          },
          maybeSingle() {
            const row = rows.find((entry) =>
              filters.every((filter) => entry[filter.column] === filter.value),
            );
            return Promise.resolve({ data: row ?? null, error: null });
          },
          upsert(payload: Record<string, unknown>) {
            upsertPayload = payload;
            return builder;
          },
          single() {
            if (!upsertPayload) {
              return Promise.resolve({
                data: null,
                error: { message: "missing upsert" },
              });
            }

            const existingIndex = rows.findIndex(
              (row) => row.user_id === upsertPayload!.user_id,
            );
            const next = {
              created_at:
                existingIndex >= 0
                  ? rows[existingIndex]!.created_at
                  : "2026-06-01T12:00:00.000Z",
              ...upsertPayload,
            };

            if (existingIndex >= 0) {
              rows[existingIndex] = next;
            } else {
              rows.push(next);
            }

            return Promise.resolve({ data: next, error: null });
          },
        };

        return builder;
      },
    };
  }

  return { rows, reset, createAdminSupabaseClient };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

import {
  getBrandSettingsForUser,
  upsertBrandSettingsForUser,
} from "@/services/brand/brand-settings.service";

describe("brand settings service", () => {
  beforeEach(() => {
    tables.reset();
  });

  it("returns empty defaults when no row exists", async () => {
    await expect(getBrandSettingsForUser("user-1")).resolves.toEqual({
      backgroundPreset: null,
      onModelBackgroundSceneId: null,
      modelId: null,
      updatedAt: null,
    });
  });

  it("upserts house background and model", async () => {
    const saved = await upsertBrandSettingsForUser("user-1", {
      backgroundPreset: "soft_black",
      onModelBackgroundSceneId: "yellow-lamp",
      modelId: "amani",
    });

    expect(saved.backgroundPreset).toBe("soft_black");
    expect(saved.onModelBackgroundSceneId).toBe("yellow-lamp");
    expect(saved.modelId).toBe("amani");
    expect(tables.rows).toHaveLength(1);

    await expect(getBrandSettingsForUser("user-1")).resolves.toMatchObject({
      backgroundPreset: "soft_black",
      onModelBackgroundSceneId: "yellow-lamp",
      modelId: "amani",
    });
  });

  it("rejects invalid model ids", async () => {
    await expect(
      upsertBrandSettingsForUser("user-1", {
        backgroundPreset: "white",
        onModelBackgroundSceneId: null,
        modelId: "not-a-model" as "amani",
      }),
    ).rejects.toThrow();
  });

  it("allows clearing both defaults", async () => {
    await upsertBrandSettingsForUser("user-1", {
      backgroundPreset: "ivory",
      onModelBackgroundSceneId: "red-gallery",
      modelId: "sade",
    });

    const cleared = await upsertBrandSettingsForUser("user-1", {
      backgroundPreset: null,
      onModelBackgroundSceneId: null,
      modelId: null,
    });

    expect(cleared).toMatchObject({
      backgroundPreset: null,
      onModelBackgroundSceneId: null,
      modelId: null,
    });
  });
});
