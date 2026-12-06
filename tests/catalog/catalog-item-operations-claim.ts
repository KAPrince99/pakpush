import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { from, maybeSingle, insertMaybeSingle, updateMaybeSingle } = vi.hoisted(
  () => {
    const maybeSingle = vi.fn();
    const insertMaybeSingle = vi.fn();
    const updateMaybeSingle = vi.fn();
    const from = vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle,
          })),
        })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          maybeSingle: insertMaybeSingle,
        })),
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              maybeSingle: updateMaybeSingle,
            })),
          })),
        })),
      })),
    }));
    return { from, maybeSingle, insertMaybeSingle, updateMaybeSingle };
  },
);

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({ from }),
}));

import { AppError } from "@/lib/errors";
import {
  claimCatalogItemOperation,
  fingerprintCatalogItemCreateInput,
} from "@/services/catalog/catalog-item-operations.service";

const actor = {
  userId: "user-1",
  kind: "user" as const,
  source: "ui" as const,
};

describe("claimCatalogItemOperation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fingerprints create input stably", () => {
    const a = fingerprintCatalogItemCreateInput({
      name: "Tote",
      type: "product",
      imageUrl: "https://cdn.example.com/a.jpg",
    });
    const b = fingerprintCatalogItemCreateInput({
      name: "Tote",
      type: "product",
      imageUrl: "https://cdn.example.com/a.jpg",
    });
    const c = fingerprintCatalogItemCreateInput({
      name: "Tote",
      type: "top",
      imageUrl: "https://cdn.example.com/a.jpg",
    });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("returns run for a newly inserted pending operation", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: {
        id: "op-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        input_fingerprint: "fp-1",
        status: "pending",
        item_id: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimCatalogItemOperation({
      actor,
      idempotencyKey: "key-1",
      inputFingerprint: "fp-1",
    });

    expect(result).toEqual({
      kind: "run",
      operation: expect.objectContaining({ id: "op-1", status: "pending" }),
    });
  });

  it("replays succeeded operations with the same fingerprint", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    maybeSingle.mockResolvedValue({
      data: {
        id: "op-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        input_fingerprint: "fp-1",
        status: "succeeded",
        item_id: "item-1",
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimCatalogItemOperation({
      actor,
      idempotencyKey: "key-1",
      inputFingerprint: "fp-1",
    });

    expect(result).toEqual({ kind: "replay", itemId: "item-1" });
  });

  it("rejects fingerprint mismatch on replay", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    maybeSingle.mockResolvedValue({
      data: {
        id: "op-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        input_fingerprint: "fp-1",
        status: "succeeded",
        item_id: "item-1",
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    await expect(
      claimCatalogItemOperation({
        actor,
        idempotencyKey: "key-1",
        inputFingerprint: "fp-other",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
