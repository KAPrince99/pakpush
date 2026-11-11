import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import { isCancellableScheduledPublish } from "@/lib/buffer/media-posts-delete";

describe("isCancellableScheduledPublish", () => {
  const now = Date.parse("2026-06-01T12:00:00.000Z");

  it("allows future scheduled posts with a Buffer post id", () => {
    expect(
      isCancellableScheduledPublish({
        mode: "schedule",
        scheduledAt: "2026-06-02T12:00:00.000Z",
        bufferPostId: "post_1",
        now,
      }),
    ).toBe(true);
  });

  it("rejects posted-now items", () => {
    expect(
      isCancellableScheduledPublish({
        mode: "now",
        scheduledAt: null,
        bufferPostId: "post_1",
        now,
      }),
    ).toBe(false);
  });

  it("rejects past schedules", () => {
    expect(
      isCancellableScheduledPublish({
        mode: "schedule",
        scheduledAt: "2026-05-01T12:00:00.000Z",
        bufferPostId: "post_1",
        now,
      }),
    ).toBe(false);
  });

  it("rejects missing Buffer post id", () => {
    expect(
      isCancellableScheduledPublish({
        mode: "schedule",
        scheduledAt: "2026-06-02T12:00:00.000Z",
        bufferPostId: null,
        now,
      }),
    ).toBe(false);
  });
});

const tables = vi.hoisted(() => {
  const operations: Record<string, unknown>[] = [];
  const attempts: Record<string, unknown>[] = [];

  function reset() {
    operations.length = 0;
    attempts.length = 0;
  }

  function createAdminSupabaseClient() {
    return {
      from(table: "buffer_publish_operations" | "buffer_publish_channel_attempts") {
        const filters: { column: string; value: unknown }[] = [];
        let action: "select" | "delete" = "select";
        let limitCount: number | null = null;
        let one: "maybe" | null = null;

        const builder = {
          select() {
            return builder;
          },
          delete() {
            action = "delete";
            return builder;
          },
          eq(column: string, value: unknown) {
            filters.push({ column, value });
            return builder;
          },
          limit(count: number) {
            limitCount = count;
            return builder;
          },
          maybeSingle() {
            one = "maybe";
            return builder;
          },
          then(
            onFulfilled: (value: {
              data: unknown;
              error: null | { message: string };
            }) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) {
            return Promise.resolve(run()).then(onFulfilled, onRejected);
          },
        };

        function run() {
          const store =
            table === "buffer_publish_operations" ? operations : attempts;

          if (action === "delete") {
            const kept = store.filter(
              (row) =>
                !filters.every((filter) => row[filter.column] === filter.value),
            );
            store.length = 0;
            store.push(...kept);
            return { data: null, error: null };
          }

          let rows = store.filter((row) =>
            filters.every((filter) => {
              if (filter.column === "buffer_publish_operations.user_id") {
                return true;
              }
              return row[filter.column] === filter.value;
            }),
          );

          if (table === "buffer_publish_channel_attempts" && one === "maybe") {
            const attempt = rows[0] as
              | {
                  id: string;
                  operation_id: string;
                  channel_id: string;
                  status: string;
                  buffer_post_id: string | null;
                }
              | undefined;
            if (!attempt) {
              return { data: null, error: null };
            }
            const operation = operations.find(
              (row) => row.id === attempt.operation_id,
            ) as
              | {
                  id: string;
                  user_id: string;
                  mode: "now" | "schedule";
                  scheduled_at: string | null;
                }
              | undefined;
            if (!operation) {
              return { data: null, error: null };
            }
            const userFilter = filters.find(
              (filter) =>
                filter.column === "buffer_publish_operations.user_id",
            );
            if (userFilter && operation.user_id !== userFilter.value) {
              return { data: null, error: null };
            }
            return {
              data: {
                id: attempt.id,
                operation_id: attempt.operation_id,
                channel_id: attempt.channel_id,
                status: attempt.status,
                buffer_post_id: attempt.buffer_post_id,
                buffer_publish_operations: {
                  id: operation.id,
                  user_id: operation.user_id,
                  mode: operation.mode,
                  scheduled_at: operation.scheduled_at,
                },
              },
              error: null,
            };
          }

          if (limitCount != null) {
            rows = rows.slice(0, limitCount);
          }

          return { data: rows, error: null };
        }

        return builder;
      },
    };
  }

  return {
    operations,
    attempts,
    reset,
    createAdminSupabaseClient,
    deleteBufferPost: vi.fn(),
    withFreshBufferToken: vi.fn(),
  };
});

vi.mock("server-only", () => ({}));

vi.mock("@/lib/buffer/client", () => ({
  createBufferPost: vi.fn(),
  deleteBufferPost: tables.deleteBufferPost,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

vi.mock("@/services/buffer/buffer-post.service", () => ({
  listBufferChannels: vi.fn(),
  withFreshBufferToken: tables.withFreshBufferToken,
}));

vi.mock("@/services/buffer/instagram-feed-images.service", () => ({
  ensureInstagramExportImageUrls: vi.fn(),
}));

import {
  cancelScheduledBufferPublish,
  removeSucceededBufferPublish,
} from "@/services/buffer/buffer-publish.service";

const attemptId = "11111111-1111-1111-1111-111111111111";

describe("media posts delete services", () => {
  beforeEach(() => {
    tables.reset();
    tables.deleteBufferPost.mockReset();
    tables.withFreshBufferToken.mockReset();
    tables.deleteBufferPost.mockResolvedValue({ id: "buffer_post_1" });
    tables.withFreshBufferToken.mockImplementation(
      async (_userId: string, run: (accessToken: string) => Promise<unknown>) =>
        run("access-token"),
    );

    tables.operations.push({
      id: "op_1",
      user_id: "user_1",
      mode: "schedule",
      scheduled_at: "2099-01-01T12:00:00.000Z",
    });
    tables.attempts.push({
      id: attemptId,
      operation_id: "op_1",
      channel_id: "channel_1",
      status: "succeeded",
      buffer_post_id: "buffer_post_1",
    });
  });

  it("removes local history without calling Buffer", async () => {
    const result = await removeSucceededBufferPublish("user_1", attemptId);

    expect(result).toEqual({
      attemptId,
      channelId: "channel_1",
    });
    expect(tables.attempts).toHaveLength(0);
    expect(tables.operations).toHaveLength(0);
    expect(tables.deleteBufferPost).not.toHaveBeenCalled();
  });

  it("cancels on Buffer then deletes local history", async () => {
    const result = await cancelScheduledBufferPublish("user_1", attemptId);

    expect(tables.deleteBufferPost).toHaveBeenCalledWith(
      "access-token",
      "buffer_post_1",
    );
    expect(result.channelId).toBe("channel_1");
    expect(tables.attempts).toHaveLength(0);
    expect(tables.operations).toHaveLength(0);
  });

  it("keeps local rows when Buffer delete fails", async () => {
    tables.deleteBufferPost.mockRejectedValueOnce(
      new AppError("Already published.", "VALIDATION", 400),
    );

    await expect(
      cancelScheduledBufferPublish("user_1", attemptId),
    ).rejects.toMatchObject({
      message: "Already published.",
    });
    expect(tables.attempts).toHaveLength(1);
    expect(tables.operations).toHaveLength(1);
  });

  it("rejects cancel for post-now history", async () => {
    tables.operations[0] = {
      id: "op_1",
      user_id: "user_1",
      mode: "now",
      scheduled_at: null,
    };

    await expect(
      cancelScheduledBufferPublish("user_1", attemptId),
    ).rejects.toMatchObject({
      message: "Only future scheduled posts can be cancelled on Buffer.",
    });
    expect(tables.deleteBufferPost).not.toHaveBeenCalled();
    expect(tables.attempts).toHaveLength(1);
  });
});
