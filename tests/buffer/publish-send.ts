import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import { bufferPublishImageKey } from "@/lib/buffer/image-assets";
import { BUFFER_PUBLISH_UNKNOWN_MESSAGE } from "@/lib/buffer/publish-outcome";

const publishTables = vi.hoisted(() => {
  const operations: Record<string, unknown>[] = [];
  const attempts: Record<string, unknown>[] = [];
  let operationCount = 0;
  let attemptCount = 0;
  let failNextAttemptUpdate = false;

  function reset() {
    operations.length = 0;
    attempts.length = 0;
    operationCount = 0;
    attemptCount = 0;
    failNextAttemptUpdate = false;
  }

  function matches(
    row: Record<string, unknown>,
    filters: { column: string; kind: "eq" | "in"; value: unknown }[],
  ) {
    return filters.every((filter) => {
      if (filter.kind === "eq") {
        return row[filter.column] === filter.value;
      }

      return Array.isArray(filter.value) && filter.value.includes(row[filter.column]);
    });
  }

  function createAdminSupabaseClient() {
    return {
      from(table: "buffer_publish_operations" | "buffer_publish_channel_attempts") {
        const filters: { column: string; kind: "eq" | "in"; value: unknown }[] = [];
        let action: "select" | "insert" | "update" | "delete" = "select";
        let payload: unknown = null;
        let one: "single" | "maybe" | null = null;
        let orderColumn: string | null = null;
        let orderAscending = true;

        const builder = {
          select() {
            return builder;
          },
          insert(value: unknown) {
            action = "insert";
            payload = value;
            return builder;
          },
          update(value: unknown) {
            action = "update";
            payload = value;
            return builder;
          },
          delete() {
            action = "delete";
            return builder;
          },
          eq(column: string, value: unknown) {
            filters.push({ column, kind: "eq", value });
            return builder;
          },
          in(column: string, value: unknown[]) {
            filters.push({ column, kind: "in", value });
            return builder;
          },
          order(column: string, options?: { ascending?: boolean }) {
            orderColumn = column;
            orderAscending = options?.ascending !== false;
            return builder;
          },
          single() {
            one = "single";
            return builder;
          },
          maybeSingle() {
            one = "maybe";
            return builder;
          },
          then(
            onFulfilled: (value: { data: unknown; error: null | { message: string } }) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) {
            return Promise.resolve(run()).then(onFulfilled, onRejected);
          },
        };

        function store() {
          return table === "buffer_publish_operations" ? operations : attempts;
        }

        function run() {
          const rows = store();

          if (action === "insert") {
            const incoming = Array.isArray(payload) ? payload : [payload];
            const created = incoming.map((row) => {
              const record = {
                buffer_post_id: null,
                error_message: null,
                ...(row as Record<string, unknown>),
                id:
                  table === "buffer_publish_operations"
                    ? `operation-${++operationCount}`
                    : `attempt-${++attemptCount}`,
                created_at: new Date(Date.UTC(2026, 10, 1, 18, attemptCount, operationCount)).toISOString(),
              };
              rows.push(record);
              return record;
            });

            if (one === "single") {
              return {
                data: created[0] ?? null,
                error: created[0] ? null : { message: "missing" },
              };
            }

            return { data: created, error: null };
          }

          const found = rows.filter((row) => matches(row, filters));

          const column = orderColumn;

          if (column) {
            found.sort((left, right) => {
              const comparison = String(left[column]).localeCompare(String(right[column]));
              return orderAscending ? comparison : -comparison;
            });
          }

          if (action === "delete") {
            const remaining = rows.filter((row) => !matches(row, filters));
            rows.length = 0;
            rows.push(...remaining);
            return { data: null, error: null };
          }

          if (action === "update") {
            const nextStatus =
              payload &&
              typeof payload === "object" &&
              "status" in (payload as Record<string, unknown>)
                ? (payload as Record<string, unknown>).status
                : null;
            // Fail outcome writes (succeeded/failed/unknown), not pending→sending claims.
            if (
              table === "buffer_publish_channel_attempts" &&
              failNextAttemptUpdate &&
              nextStatus !== "sending"
            ) {
              failNextAttemptUpdate = false;
              return { data: null, error: { message: "write failed" } };
            }

            for (const row of found) {
              Object.assign(row, payload);
            }
            if (one === "single" || one === "maybe") {
              return { data: found[0] ?? null, error: null };
            }
            return { data: found, error: null };
          }

          if (one === "single" || one === "maybe") {
            return { data: found[0] ?? null, error: null };
          }

          return { data: found, error: null };
        }

        return builder;
      },
    };
  }

  return {
    operations,
    attempts,
    reset,
    failNextAttemptUpdateOnce() {
      failNextAttemptUpdate = true;
    },
    createAdminSupabaseClient,
    createBufferPost: vi.fn(),
    listBufferChannels: vi.fn(),
    withFreshBufferToken: vi.fn(),
  };
});

vi.mock("server-only", () => ({}));

vi.mock("@/lib/buffer/client", () => ({
  createBufferPost: publishTables.createBufferPost,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: publishTables.createAdminSupabaseClient,
}));

vi.mock("@/services/buffer/buffer-post.service", () => ({
  listBufferChannels: publishTables.listBufferChannels,
  withFreshBufferToken: publishTables.withFreshBufferToken,
}));

const ensureInstagramExportImageUrls = vi.hoisted(() =>
  vi.fn(
    async (input: {
      imageUrls: readonly string[];
      format?: "post" | "story";
    }) =>
      input.imageUrls.map((_url, index) =>
        input.format === "story"
          ? `https://cdn.example.com/ig-story-${index}.jpg`
          : `https://cdn.example.com/ig-feed-${index}.jpg`,
      ),
  ),
);

vi.mock("@/services/buffer/instagram-feed-images.service", () => ({
  ensureInstagramExportImageUrls,
  ensureInstagramFeedImageUrls: (input: {
    imageUrls: readonly string[];
  }) => ensureInstagramExportImageUrls({ ...input, format: "post" }),
}));

import {
  saveBufferPublish,
  saveBufferPublishAgain,
  sendPendingBufferPublish,
} from "@/services/buffer/buffer-publish.service";

const imageUrls = [
  "https://cdn.example.com/front.jpg",
  "https://cdn.example.com/back.jpg",
];

const instagramFeedUrls = [
  "https://cdn.example.com/ig-feed-0.jpg",
  "https://cdn.example.com/ig-feed-1.jpg",
];

const publishInput = {
  caption: "Studio look",
  channelIds: ["channel-instagram", "channel-twitter"],
  imageUrls,
  mode: "now" as const,
};

describe("Buffer publish send", () => {
  beforeEach(() => {
    publishTables.reset();
    publishTables.createBufferPost.mockReset();
    publishTables.listBufferChannels.mockReset();
    publishTables.withFreshBufferToken.mockReset();
    ensureInstagramExportImageUrls.mockClear();
    publishTables.listBufferChannels.mockResolvedValue([
      {
        id: "channel-instagram",
        name: "Instagram",
        service: "instagram",
        organizationName: "Pak",
      },
      {
        id: "channel-twitter",
        name: "pakstudios",
        service: "twitter",
        organizationName: "Pak",
      },
    ]);
    publishTables.withFreshBufferToken.mockImplementation(
      async (_userId: string, run: (accessToken: string) => Promise<unknown>) =>
        run("access-token"),
    );
    publishTables.createBufferPost.mockImplementation(
      async (_accessToken: string, input: { channelId: string }) => {
        if (input.channelId === "channel-twitter") {
          throw new AppError("Invalid post: the photo could not be posted.", "VALIDATION", 400);
        }

        return { id: "post-instagram" };
      },
    );
  });

  it("keeps both channel results when one Buffer call fails", async () => {
    const saved = await saveBufferPublish("user-1", publishInput);
    const sent = await sendPendingBufferPublish("user-1", saved.id);
    const channels = [...sent.channels].sort((left, right) =>
      left.channelId.localeCompare(right.channelId),
    );

    expect(publishTables.listBufferChannels).toHaveBeenCalledWith("user-1", {
      force: true,
    });
    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(2);
    expect(
      publishTables.createBufferPost.mock.calls
        .map((call) => call[1].channelId)
        .sort(),
    ).toEqual(["channel-instagram", "channel-twitter"]);
    expect(ensureInstagramExportImageUrls).toHaveBeenCalledTimes(2);
    expect(ensureInstagramExportImageUrls).toHaveBeenCalledWith({
      userId: "user-1",
      operationId: saved.id,
      imageUrls,
      format: "post",
    });
    expect(
      publishTables.createBufferPost.mock.calls.find(
        (call) => call[1].channelId === "channel-instagram",
      )?.[1].imageUrls,
    ).toEqual(instagramFeedUrls);
    expect(
      publishTables.createBufferPost.mock.calls.find(
        (call) => call[1].channelId === "channel-twitter",
      )?.[1].imageUrls,
    ).toEqual(instagramFeedUrls);
    expect(sent.id).toBe(saved.id);
    expect(sent.imageKey).toBe(bufferPublishImageKey(imageUrls));
    expect(channels).toEqual([
      expect.objectContaining({
        channelId: "channel-instagram",
        status: "succeeded",
        bufferPostId: "post-instagram",
        errorMessage: null,
      }),
      expect.objectContaining({
        channelId: "channel-twitter",
        status: "failed",
        bufferPostId: null,
        errorMessage: "Invalid post: the photo could not be posted.",
      }),
    ]);
    expect(publishTables.operations).toHaveLength(1);
    expect(publishTables.attempts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          channel_id: "channel-instagram",
          status: "succeeded",
          buffer_post_id: "post-instagram",
          error_message: null,
        }),
        expect.objectContaining({
          channel_id: "channel-twitter",
          status: "failed",
          buffer_post_id: null,
          error_message: "Invalid post: the photo could not be posted.",
        }),
      ]),
    );
  });

  it("does not send a channel that already succeeded", async () => {
    const saved = await saveBufferPublish("user-1", publishInput);
    await sendPendingBufferPublish("user-1", saved.id);

    publishTables.createBufferPost.mockClear();
    publishTables.createBufferPost.mockImplementation(async (_accessToken: string, input: { channelId: string }) => ({
      id: input.channelId === "channel-twitter" ? "post-twitter" : "post-instagram-again",
    }));

    const again = await saveBufferPublish("user-1", publishInput);
    const resent = await sendPendingBufferPublish("user-1", again.id);
    const channels = [...resent.channels].sort((left, right) =>
      left.channelId.localeCompare(right.channelId),
    );

    expect(again.reused).toBe(true);
    expect(again.id).toBe(saved.id);
    expect(publishTables.operations).toHaveLength(1);
    expect(publishTables.attempts).toHaveLength(2);
    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(1);
    expect(publishTables.createBufferPost.mock.calls.map((call) => call[1].channelId)).toEqual([
      "channel-twitter",
    ]);
    expect(channels).toEqual([
      expect.objectContaining({
        channelId: "channel-instagram",
        status: "succeeded",
        bufferPostId: "post-instagram",
        errorMessage: null,
      }),
      expect.objectContaining({
        channelId: "channel-twitter",
        status: "succeeded",
        bufferPostId: "post-twitter",
        errorMessage: null,
      }),
    ]);
  });

  it("creates a new operation when the same images are queued again after success", async () => {
    publishTables.createBufferPost.mockResolvedValue({ id: "post-1" });

    const first = await saveBufferPublish("user-1", {
      ...publishInput,
      caption: "First caption",
      channelIds: ["channel-instagram"],
    });
    await sendPendingBufferPublish("user-1", first.id);

    publishTables.createBufferPost.mockClear();
    publishTables.createBufferPost.mockResolvedValue({ id: "post-2" });

    const second = await saveBufferPublish("user-1", {
      ...publishInput,
      caption: "Second caption",
      channelIds: ["channel-instagram"],
      mode: "schedule",
      scheduledAt: "2099-11-04T18:00:00.000Z",
    });
    const sent = await sendPendingBufferPublish("user-1", second.id);

    expect(second.reused).toBe(false);
    expect(second.id).not.toBe(first.id);
    expect(publishTables.operations).toHaveLength(2);
    expect(publishTables.operations[1]).toEqual(
      expect.objectContaining({
        id: second.id,
        caption: "Second caption",
        mode: "schedule",
        scheduled_at: "2099-11-04T18:00:00.000Z",
      }),
    );
    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(1);
    expect(publishTables.createBufferPost.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({
        channelId: "channel-instagram",
        caption: "Second caption",
        mode: "schedule",
        scheduledAt: "2099-11-04T18:00:00.000Z",
      }),
    );
    expect(sent.channels).toEqual([
      expect.objectContaining({
        channelId: "channel-instagram",
        status: "succeeded",
        bufferPostId: "post-2",
      }),
    ]);
  });

  it("retries a failed INTERNAL Buffer error without resending succeeded channels", async () => {
    publishTables.createBufferPost.mockImplementation(
      async (_accessToken: string, input: { channelId: string }) => {
        if (input.channelId === "channel-twitter") {
          throw new AppError("Buffer could not post that.", "INTERNAL", 500);
        }

        return { id: "post-instagram" };
      },
    );

    const saved = await saveBufferPublish("user-1", publishInput);
    const sent = await sendPendingBufferPublish("user-1", saved.id);

    expect(sent.channels).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          channelId: "channel-instagram",
          status: "succeeded",
          bufferPostId: "post-instagram",
          errorMessage: null,
        }),
        expect.objectContaining({
          channelId: "channel-twitter",
          status: "failed",
          bufferPostId: null,
          errorMessage: "Buffer could not post that.",
        }),
      ]),
    );

    publishTables.createBufferPost.mockClear();
    publishTables.createBufferPost.mockResolvedValue({ id: "post-twitter-again" });

    const again = await saveBufferPublish("user-1", publishInput);
    const resent = await sendPendingBufferPublish("user-1", again.id);

    expect(again.id).toBe(saved.id);
    expect(publishTables.operations).toHaveLength(1);
    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(1);
    expect(publishTables.createBufferPost.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ channelId: "channel-twitter" }),
    );
    expect(resent.channels).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          channelId: "channel-instagram",
          status: "succeeded",
          bufferPostId: "post-instagram",
        }),
        expect.objectContaining({
          channelId: "channel-twitter",
          status: "succeeded",
          bufferPostId: "post-twitter-again",
        }),
      ]),
    );
  });

  it("stores unknown when the post id cannot be saved, then allows retry", async () => {
    const oneChannel = {
      ...publishInput,
      channelIds: ["channel-instagram"],
    };

    publishTables.createBufferPost.mockResolvedValue({ id: "post-instagram" });
    const saved = await saveBufferPublish("user-1", oneChannel);
    publishTables.failNextAttemptUpdateOnce();
    const sent = await sendPendingBufferPublish("user-1", saved.id);

    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(1);
    expect(sent.channels).toEqual([
      expect.objectContaining({
        channelId: "channel-instagram",
        status: "unknown",
        bufferPostId: null,
        errorMessage: BUFFER_PUBLISH_UNKNOWN_MESSAGE,
      }),
    ]);
    expect(publishTables.attempts).toEqual([
      expect.objectContaining({
        channel_id: "channel-instagram",
        status: "unknown",
        buffer_post_id: null,
        error_message: BUFFER_PUBLISH_UNKNOWN_MESSAGE,
      }),
    ]);

    publishTables.createBufferPost.mockClear();
    publishTables.createBufferPost.mockResolvedValue({ id: "post-instagram-retry" });
    const again = await saveBufferPublish("user-1", oneChannel);
    const resent = await sendPendingBufferPublish("user-1", again.id);

    expect(again.id).toBe(saved.id);
    expect(publishTables.createBufferPost).toHaveBeenCalledTimes(1);
    expect(resent.channels).toEqual([
      expect.objectContaining({
        channelId: "channel-instagram",
        status: "succeeded",
        bufferPostId: "post-instagram-retry",
      }),
    ]);
  });
});
