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

import {
  claimCaptionOperation,
  fingerprintCaptionInput,
} from "@/services/captions/caption-operations.service";
import { AppError } from "@/lib/errors";

const actor = {
  userId: "user-1",
  kind: "user" as const,
  source: "ui" as const,
};

describe("claimCaptionOperation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fingerprints caption input stably", () => {
    const a = fingerprintCaptionInput({
      imageUrls: ["https://cdn.example.com/a.jpg"],
      platform: "instagram",
    });
    const b = fingerprintCaptionInput({
      imageUrls: ["https://cdn.example.com/a.jpg"],
      platform: "instagram",
    });
    const c = fingerprintCaptionInput({
      imageUrls: ["https://cdn.example.com/a.jpg"],
      platform: "facebook",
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
        caption: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimCaptionOperation({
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
        caption: "Stored caption",
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimCaptionOperation({
      actor,
      idempotencyKey: "key-1",
      inputFingerprint: "fp-1",
    });

    expect(result).toEqual({
      kind: "replay",
      caption: "Stored caption",
    });
  });

  it("conflicts when the same key is reused with different input", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    maybeSingle.mockResolvedValue({
      data: {
        id: "op-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        input_fingerprint: "fp-old",
        status: "succeeded",
        caption: "Stored caption",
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
      claimCaptionOperation({
        actor,
        idempotencyKey: "key-1",
        inputFingerprint: "fp-new",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("conflicts while an operation is still pending", async () => {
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
        status: "pending",
        caption: null,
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
      claimCaptionOperation({
        actor,
        idempotencyKey: "key-1",
        inputFingerprint: "fp-1",
      }),
    ).rejects.toThrow(/already generating/);
  });

  it("allows retry after a failed operation", async () => {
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
        status: "failed",
        caption: null,
        error_code: "INTERNAL",
        error_message: "vision failed",
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });
    updateMaybeSingle.mockResolvedValue({
      data: {
        id: "op-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        input_fingerprint: "fp-1",
        status: "pending",
        caption: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:01.000Z",
      },
      error: null,
    });

    const result = await claimCaptionOperation({
      actor,
      idempotencyKey: "key-1",
      inputFingerprint: "fp-1",
    });

    expect(result.kind).toBe("run");
    if (result.kind === "run") {
      expect(result.operation.status).toBe("pending");
    }
  });
});
