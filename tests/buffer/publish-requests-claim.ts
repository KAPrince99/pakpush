import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { from, insertMaybeSingle, getMaybeSingle, updateMaybeSingle } = vi.hoisted(
  () => {
    const insertMaybeSingle = vi.fn();
    const getMaybeSingle = vi.fn();
    const updateMaybeSingle = vi.fn();
    const from = vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: getMaybeSingle,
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
    return { from, insertMaybeSingle, getMaybeSingle, updateMaybeSingle };
  },
);

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({ from }),
}));

import {
  claimBufferPublishRequest,
  fingerprintCancelPublishInput,
  fingerprintPreparedPublishInput,
} from "@/services/buffer/buffer-publish-requests.service";
import { AppError } from "@/lib/errors";

const actor = {
  userId: "user-1",
  kind: "user" as const,
  source: "ui" as const,
};

describe("buffer publish request claim", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fingerprints prepared publish input by ordered payload", () => {
    const input = {
      posts: [
        {
          channelId: "ch-1",
          imageUrls: ["https://cdn.example.com/a.jpg"],
          caption: "Hello",
          format: "post" as const,
          mode: "now" as const,
        },
      ],
    };
    const a = fingerprintPreparedPublishInput(input);
    const b = fingerprintPreparedPublishInput(input);
    const c = fingerprintPreparedPublishInput({
      posts: [
        {
          ...input.posts[0]!,
          caption: "Changed",
        },
      ],
    });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(fingerprintCancelPublishInput("attempt-1")).not.toBe(a);
  });

  it("returns run for a newly inserted request", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: {
        id: "req-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        kind: "publish",
        input_fingerprint: "fp-1",
        status: "pending",
        result_json: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimBufferPublishRequest({
      actor,
      idempotencyKey: "key-1",
      kind: "publish",
      inputFingerprint: "fp-1",
    });

    expect(result.kind).toBe("run");
  });

  it("replays succeeded requests with the same fingerprint", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    getMaybeSingle.mockResolvedValue({
      data: {
        id: "req-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        kind: "publish",
        input_fingerprint: "fp-1",
        status: "succeeded",
        result_json: {
          mode: "now",
          channels: [],
        },
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });

    const result = await claimBufferPublishRequest({
      actor,
      idempotencyKey: "key-1",
      kind: "publish",
      inputFingerprint: "fp-1",
    });

    expect(result).toEqual({
      kind: "replay",
      result: { mode: "now", channels: [] },
    });
  });

  it("conflicts when the same key is reused with different input", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    getMaybeSingle.mockResolvedValue({
      data: {
        id: "req-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        kind: "publish",
        input_fingerprint: "fp-old",
        status: "succeeded",
        result_json: { mode: "now", channels: [] },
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
      claimBufferPublishRequest({
        actor,
        idempotencyKey: "key-1",
        kind: "publish",
        inputFingerprint: "fp-new",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("allows retry after a failed request", async () => {
    insertMaybeSingle.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    getMaybeSingle.mockResolvedValue({
      data: {
        id: "req-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        kind: "cancel",
        input_fingerprint: "fp-1",
        status: "failed",
        result_json: null,
        error_code: "INTERNAL",
        error_message: "failed",
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    });
    updateMaybeSingle.mockResolvedValue({
      data: {
        id: "req-1",
        user_id: "user-1",
        idempotency_key: "key-1",
        kind: "cancel",
        input_fingerprint: "fp-1",
        status: "pending",
        result_json: null,
        error_code: null,
        error_message: null,
        actor_kind: "user",
        actor_source: "ui",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:01.000Z",
      },
      error: null,
    });

    const result = await claimBufferPublishRequest({
      actor,
      idempotencyKey: "key-1",
      kind: "cancel",
      inputFingerprint: "fp-1",
    });

    expect(result.kind).toBe("run");
  });
});
