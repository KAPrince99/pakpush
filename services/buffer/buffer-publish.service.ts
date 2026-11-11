import "server-only";

import { createBufferPost, deleteBufferPost } from "@/lib/buffer/client";
import { isCancellableScheduledPublish } from "@/lib/buffer/media-posts-delete";
import { AppError, logServerError } from "@/lib/errors";
import {
  bufferPublishChannelOutcome,
  BUFFER_PUBLISH_UNKNOWN_MESSAGE,
} from "@/lib/buffer/publish-outcome";
import {
  bufferPublishImageKey,
  isBufferInstagramService,
} from "@/lib/buffer/image-assets";
import {
  canPostBufferPublishAgain,
  channelAfterRetry,
  latestPublishOperation,
  missingPublishChannel,
  operationToReuse,
  pendingPublishChannels,
  retryablePublishChannels,
} from "@/lib/buffer/publish-save";
import { publishBufferPostInputSchema } from "@/schemas/buffer/buffer.schema";
import { publishPreparedBufferPostsInputSchema } from "@/schemas/buffer/prepared-content.schema";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  listBufferChannels,
  withFreshBufferToken,
} from "@/services/buffer/buffer-post.service";
import { ensureInstagramExportImageUrls } from "@/services/buffer/instagram-feed-images.service";
import type {
  SucceededBufferPublish,
  SucceededBufferPublishesPage,
} from "@/types/buffer-publish-history";

export type {
  SucceededBufferPublish,
  SucceededBufferPublishesPage,
} from "@/types/buffer-publish-history";

export type SavedBufferPublishChannel = {
  id: string;
  channelId: string;
  status: "pending" | "succeeded" | "failed" | "unknown";
  bufferPostId: string | null;
  errorMessage: string | null;
};

export type SavedBufferPublish = {
  id: string;
  imageKey: string;
  reused: boolean;
  channels: SavedBufferPublishChannel[];
};

type OperationRow = {
  id: string;
  image_key: string;
  caption: string;
  image_urls: string[];
  format?: "post" | "story" | null;
  mode: "now" | "schedule";
  scheduled_at: string | null;
  created_at?: string;
};

type AttemptRow = {
  id: string;
  operation_id: string;
  channel_id: string;
  status: SavedBufferPublishChannel["status"];
  buffer_post_id: string | null;
  error_message: string | null;
};

function toChannel(row: AttemptRow): SavedBufferPublishChannel {
  return {
    id: row.id,
    channelId: row.channel_id,
    status: row.status,
    bufferPostId: row.buffer_post_id,
    errorMessage: row.error_message,
  };
}

type OperationWithChannels = {
  id: string;
  imageKey: string;
  caption: string;
  mode: "now" | "schedule";
  scheduledAt: string | null;
  channels: SavedBufferPublishChannel[];
};

async function attachAttempts(operations: OperationRow[]) {
  if (operations.length === 0) {
    return [] as OperationWithChannels[];
  }

  const supabase = createAdminSupabaseClient();
  const { data: attempts, error: attemptError } = await supabase
    .from("buffer_publish_channel_attempts")
    .select("id, operation_id, channel_id, status, buffer_post_id, error_message")
    .in(
      "operation_id",
      operations.map((operation) => operation.id),
    );

  if (attemptError) {
    logServerError(attemptError, "bufferPublish.read");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const rows = (attempts ?? []) as AttemptRow[];

  return operations.map((operation) => ({
    id: operation.id,
    imageKey: operation.image_key,
    caption: operation.caption,
    mode: operation.mode,
    scheduledAt: operation.scheduled_at,
    channels: rows.filter((row) => row.operation_id === operation.id).map(toChannel),
  }));
}

async function readOperationsForPhotos(userId: string, imageKey: string) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_operations")
    .select("id, image_key, caption, format, mode, scheduled_at, created_at")
    .eq("user_id", userId)
    .eq("image_key", imageKey)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "bufferPublish.read");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  return attachAttempts((data ?? []) as OperationRow[]);
}

/** Exact image key plus per-channel scoped keys (`base::channelId`). */
async function readOperationsForPhotoSet(
  userId: string,
  imageUrls: readonly string[],
) {
  const baseKey = bufferPublishImageKey(imageUrls);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_operations")
    .select(
      "id, image_key, caption, format, mode, scheduled_at, created_at, image_urls",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    logServerError(error, "bufferPublish.read");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const operations = ((data ?? []) as OperationRow[]).filter(
    (operation) =>
      operation.image_key === baseKey ||
      operation.image_key.startsWith(`${baseKey}::`),
  );

  return attachAttempts(operations);
}

export type LatestBufferPublish = {
  id: string;
  imageKey: string;
  caption: string;
  mode: "now" | "schedule";
  scheduledAt: string | null;
  channels: SavedBufferPublishChannel[];
};

export async function readLatestBufferPublish(
  userId: string,
  imageUrls: readonly string[],
) {
  const operations = await readOperationsForPhotoSet(userId, imageUrls);
  const latest = latestPublishOperation(operations);

  if (!latest) {
    return null;
  }

  const channelsById = new Map<string, SavedBufferPublishChannel>();
  for (const operation of operations) {
    for (const channel of operation.channels) {
      if (!channelsById.has(channel.channelId)) {
        channelsById.set(channel.channelId, channel);
      }
    }
  }

  return {
    id: latest.id,
    imageKey: latest.imageKey,
    caption: latest.caption,
    mode: latest.mode,
    scheduledAt: latest.scheduledAt,
    channels: [...channelsById.values()],
  } satisfies LatestBufferPublish;
}

type PublishInput = {
  caption: string;
  channelIds: string[];
  imageUrls: string[];
  imageKey: string;
  format: "post" | "story";
  mode: "now" | "schedule";
  scheduledAt?: string;
};

async function parsedPublish(userId: string, input: unknown) {
  const parsed = publishBufferPostInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message ?? "Check the post and try again.",
      "VALIDATION",
      400,
    );
  }

  const connected = await listBufferChannels(userId, { force: true });

  if (missingPublishChannel(parsed.data.channelIds, connected.map((channel) => channel.id))) {
    throw new AppError("Choose a connected channel.", "VALIDATION", 400);
  }

  return parsed.data;
}

async function insertBufferPublish(userId: string, input: PublishInput) {
  const supabase = createAdminSupabaseClient();
  const scheduledAt =
    input.mode === "schedule" && input.scheduledAt
      ? new Date(input.scheduledAt).toISOString()
      : null;
  const { data: created, error: createError } = await supabase
    .from("buffer_publish_operations")
    .insert({
      user_id: userId,
      caption: input.caption,
      image_urls: input.imageUrls,
      image_key: input.imageKey,
      format: input.format,
      mode: input.mode,
      scheduled_at: scheduledAt,
    })
    .select("id, image_key, caption, image_urls, format, mode, scheduled_at")
    .single();

  if (createError || !created) {
    logServerError(createError, "bufferPublish.insert");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const operation = created as OperationRow;
  const { data: attempts, error: attemptError } = await supabase
    .from("buffer_publish_channel_attempts")
    .insert(
      input.channelIds.map((channelId) => ({
        operation_id: operation.id,
        channel_id: channelId,
        status: "pending" as const,
      })),
    )
    .select("id, operation_id, channel_id, status, buffer_post_id, error_message");

  if (attemptError || !attempts) {
    logServerError(attemptError, "bufferPublish.insert");
    await supabase.from("buffer_publish_operations").delete().eq("id", operation.id);
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  return {
    id: operation.id,
    imageKey: operation.image_key,
    reused: false,
    channels: (attempts as AttemptRow[]).map(toChannel),
  } satisfies SavedBufferPublish;
}

export async function saveBufferPublish(userId: string, input: unknown) {
  const parsed = await parsedPublish(userId, input);
  const existing = await readOperationsForPhotos(userId, parsed.imageKey);
  const reuse = operationToReuse(existing, parsed.channelIds);

  if (reuse) {
    const retryIds = retryablePublishChannels(reuse.channels)
      .filter((channel) => parsed.channelIds.includes(channel.channelId))
      .map((channel) => channel.id);

    if (retryIds.length > 0) {
      const supabase = createAdminSupabaseClient();
      const { error: retryError } = await supabase
        .from("buffer_publish_channel_attempts")
        .update({
          status: "pending",
          buffer_post_id: null,
          error_message: null,
        })
        .in("id", retryIds)
        .in("status", ["failed", "unknown"]);

      if (retryError) {
        logServerError(retryError, "bufferPublish.retry");
        throw new AppError("Unable to save that post.", "INTERNAL", 500);
      }
    }

    return {
      id: reuse.id,
      imageKey: reuse.imageKey,
      reused: true,
      channels: reuse.channels.map(channelAfterRetry),
    } satisfies SavedBufferPublish;
  }

  return insertBufferPublish(userId, parsed);
}

export async function saveBufferPublishAgain(userId: string, input: unknown) {
  const parsed = await parsedPublish(userId, input);
  const existing = await readOperationsForPhotos(userId, parsed.imageKey);

  if (!latestPublishOperation(existing)) {
    throw new AppError("Post this once before posting it again.", "VALIDATION", 400);
  }

  if (!canPostBufferPublishAgain(existing)) {
    throw new AppError(
      "Post again is unavailable while a channel is still unconfirmed.",
      "VALIDATION",
      400,
    );
  }

  return insertBufferPublish(userId, parsed);
}

async function writeChannelResult(
  rowId: string,
  result: {
    status: "succeeded" | "failed" | "unknown";
    bufferPostId: string | null;
    errorMessage: string | null;
  },
) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_publish_channel_attempts")
    .update({
      status: result.status,
      buffer_post_id: result.bufferPostId,
      error_message: result.errorMessage,
    })
    .eq("id", rowId)
    .eq("status", "pending");

  if (error) {
    logServerError(error, "bufferPublish.send");
    return false;
  }

  return true;
}

export async function sendPendingBufferPublish(userId: string, operationId: string) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_operations")
    .select("id, image_key, caption, image_urls, format, mode, scheduled_at")
    .eq("id", operationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPublish.send");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  if (!data) {
    throw new AppError("That post could not be found.", "NOT_FOUND", 404);
  }

  const operation = data as OperationRow;
  const { data: attemptData, error: attemptError } = await supabase
    .from("buffer_publish_channel_attempts")
    .select("id, operation_id, channel_id, status, buffer_post_id, error_message")
    .eq("operation_id", operation.id);

  if (attemptError) {
    logServerError(attemptError, "bufferPublish.send");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const channels = ((attemptData ?? []) as AttemptRow[]).map(toChannel);
  const pending = pendingPublishChannels(channels);

  if (pending.length === 0) {
    return {
      id: operation.id,
      imageKey: operation.image_key,
      reused: true,
      channels,
    } satisfies SavedBufferPublish;
  }

  const connected = await listBufferChannels(userId, { force: true });
  const services = new Map(connected.map((channel) => [channel.id, channel.service]));

  const sent = await withFreshBufferToken(userId, async (accessToken) => {
    const settled = await Promise.allSettled(
      pending.map(async (channel) => {
        const service = services.get(channel.channelId);

        if (!service) {
          const failed = {
            status: "failed" as const,
            bufferPostId: null,
            errorMessage: "Choose a connected channel.",
          };
          await writeChannelResult(channel.id, failed);
          return { ...channel, ...failed };
        }

        try {
          const format = operation.format === "story" ? "story" : "post";
          // Instagram stories stay 9:16; every other send uses the 4:5 feed master.
          const exportFormat =
            isBufferInstagramService(service) && format === "story"
              ? "story"
              : "post";
          const imageUrls = await ensureInstagramExportImageUrls({
            userId,
            operationId: operation.id,
            imageUrls: operation.image_urls,
            format: exportFormat,
          });

          const post = await createBufferPost(accessToken, {
            caption: operation.caption,
            channelId: channel.channelId,
            imageUrls,
            mode: operation.mode,
            scheduledAt: operation.scheduled_at ?? undefined,
            service,
            format,
          });
          const succeeded = {
            status: "succeeded" as const,
            bufferPostId: post.id,
            errorMessage: null,
          };
          const saved = await writeChannelResult(channel.id, succeeded);

          if (saved) {
            return { ...channel, ...succeeded };
          }

          logServerError({ bufferPostId: post.id }, "bufferPublish.send.unconfirmed");
          const unknown = {
            status: "unknown" as const,
            bufferPostId: null,
            errorMessage: BUFFER_PUBLISH_UNKNOWN_MESSAGE,
          };
          await writeChannelResult(channel.id, unknown);
          return { ...channel, ...unknown };
        } catch (sendError) {
          logServerError(sendError, "bufferPublish.send.channel");
          const outcome = bufferPublishChannelOutcome(sendError);
          await writeChannelResult(channel.id, {
            status: outcome.status,
            bufferPostId: null,
            errorMessage: outcome.errorMessage,
          });
          return {
            ...channel,
            status: outcome.status,
            bufferPostId: null,
            errorMessage: outcome.errorMessage,
          };
        }
      }),
    );

    return settled.map((result, index) => {
      if (result.status === "fulfilled") {
        return result.value;
      }

      logServerError(result.reason, "bufferPublish.send");
      return {
        ...pending[index],
        status: "unknown" as const,
        bufferPostId: null,
        errorMessage: BUFFER_PUBLISH_UNKNOWN_MESSAGE,
      };
    });
  });

  const sentById = new Map(sent.map((channel) => [channel.id, channel]));

  return {
    id: operation.id,
    imageKey: operation.image_key,
    reused: false,
    channels: channels.map((channel) => sentById.get(channel.id) ?? channel),
  } satisfies SavedBufferPublish;
}

export type PreparedBufferPublishResult = {
  mode: "now" | "schedule";
  channels: SavedBufferPublishChannel[];
};

function channelPublishFailure(
  channelId: string,
  error: unknown,
): SavedBufferPublishChannel {
  const message =
    error instanceof AppError
      ? error.message.slice(0, 200)
      : "Buffer could not post that.";

  return {
    id: channelId,
    channelId,
    status: "failed",
    bufferPostId: null,
    errorMessage: message,
  };
}

/**
 * Publish prepared posts: one Buffer operation per channel.
 * Deliberate re-posts of the same images always send again (new op after prior success).
 * Failed/unknown attempts on an existing op are still retried via saveBufferPublish reuse.
 */
export async function publishPreparedBufferPosts(
  userId: string,
  input: unknown,
): Promise<PreparedBufferPublishResult> {
  const parsed = publishPreparedBufferPostsInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message ?? "Check the post and try again.",
      "VALIDATION",
      400,
    );
  }

  let connectedIds: Set<string> | null = null;
  try {
    const connected = await listBufferChannels(userId, { force: true });
    connectedIds = new Set(connected.map((channel) => channel.id));
  } catch (error) {
    // Don't abort the action as a single generic failure — surface it per channel.
    const failed = parsed.data.posts.map((post) =>
      channelPublishFailure(post.channelId, error),
    );
    return {
      mode: parsed.data.posts.some((post) => post.mode === "schedule")
        ? "schedule"
        : "now",
      channels: failed,
    };
  }

  const channels: SavedBufferPublishChannel[] = [];
  let resultMode: "now" | "schedule" = "now";

  for (const post of parsed.data.posts) {
    if (post.mode === "schedule") {
      resultMode = "schedule";
    }

    if (!connectedIds.has(post.channelId)) {
      channels.push({
        id: post.channelId,
        channelId: post.channelId,
        status: "failed",
        bufferPostId: null,
        errorMessage: "Choose a connected channel.",
      });
      continue;
    }

    try {
      const saved = await saveBufferPublish(userId, {
        caption: post.caption,
        channelIds: [post.channelId],
        imageUrls: post.imageUrls,
        format: post.format,
        mode: post.mode,
        scheduledAt: post.scheduledAt,
      });
      const sent = await sendPendingBufferPublish(userId, saved.id);
      channels.push(...sent.channels);
    } catch (error) {
      channels.push(channelPublishFailure(post.channelId, error));
    }
  }

  return { mode: resultMode, channels };
}

type SucceededOperationJoin = {
  id: string;
  user_id: string;
  caption: string;
  image_urls: string[];
  format: "post" | "story" | null;
  mode: "now" | "schedule";
  scheduled_at: string | null;
  created_at: string;
};

type SucceededAttemptJoinRow = {
  id: string;
  channel_id: string;
  buffer_post_id: string | null;
  created_at: string;
  buffer_publish_operations: SucceededOperationJoin | SucceededOperationJoin[] | null;
};

function operationFromJoin(
  value: SucceededAttemptJoinRow["buffer_publish_operations"],
): SucceededOperationJoin | null {
  if (!value) {
    return null;
  }
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value;
}

export async function listSucceededBufferPublishes(
  userId: string,
  options: {
    channelId?: string | null;
    offset?: number;
    limit?: number;
  } = {},
): Promise<SucceededBufferPublishesPage> {
  const offset = Math.max(0, options.offset ?? 0);
  const limit = Math.min(Math.max(1, options.limit ?? 60), 100);
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("buffer_publish_channel_attempts")
    .select(
      `
      id,
      channel_id,
      buffer_post_id,
      created_at,
      buffer_publish_operations!inner (
        id,
        user_id,
        caption,
        image_urls,
        format,
        mode,
        scheduled_at,
        created_at
      )
    `,
      { count: "exact" },
    )
    .eq("status", "succeeded")
    .eq("buffer_publish_operations.user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (options.channelId) {
    query = query.eq("channel_id", options.channelId);
  }

  const { data, error, count } = await query;

  if (error) {
    logServerError(error, "bufferPublish.listSucceeded");
    throw new AppError("Unable to load media posts.", "INTERNAL", 500);
  }

  const rows = (data ?? []) as SucceededAttemptJoinRow[];
  const items: SucceededBufferPublish[] = [];

  for (const row of rows) {
    const operation = operationFromJoin(row.buffer_publish_operations);
    if (!operation) {
      continue;
    }
    const imageUrls = Array.isArray(operation.image_urls)
      ? operation.image_urls.filter((url) => typeof url === "string" && url.length > 0)
      : [];
    const imageUrl = imageUrls[0];
    if (!imageUrl) {
      continue;
    }

    items.push({
      attemptId: row.id,
      operationId: operation.id,
      channelId: row.channel_id,
      imageUrl,
      imageUrls,
      caption: operation.caption,
      format: operation.format === "story" ? "story" : "post",
      mode: operation.mode,
      scheduledAt: operation.scheduled_at,
      createdAt: operation.created_at || row.created_at,
      bufferPostId: row.buffer_post_id,
    });
  }

  const totalCount = count ?? items.length;
  const nextOffset =
    offset + limit < totalCount ? offset + limit : null;

  return { items, totalCount, nextOffset };
}

type OwnedSucceededAttempt = {
  attemptId: string;
  operationId: string;
  channelId: string;
  bufferPostId: string | null;
  mode: "now" | "schedule";
  scheduledAt: string | null;
};

async function readOwnedSucceededAttempt(
  userId: string,
  attemptId: string,
): Promise<OwnedSucceededAttempt> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_channel_attempts")
    .select(
      `
      id,
      operation_id,
      channel_id,
      status,
      buffer_post_id,
      buffer_publish_operations!inner (
        id,
        user_id,
        mode,
        scheduled_at
      )
    `,
    )
    .eq("id", attemptId)
    .eq("status", "succeeded")
    .eq("buffer_publish_operations.user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPublish.readOwnedAttempt");
    throw new AppError("Unable to update that post.", "INTERNAL", 500);
  }

  if (!data) {
    throw new AppError("That post is no longer available.", "NOT_FOUND", 404);
  }

  const row = data as {
    id: string;
    operation_id: string;
    channel_id: string;
    buffer_post_id: string | null;
    buffer_publish_operations:
      | {
          id: string;
          user_id: string;
          mode: "now" | "schedule";
          scheduled_at: string | null;
        }
      | Array<{
          id: string;
          user_id: string;
          mode: "now" | "schedule";
          scheduled_at: string | null;
        }>
      | null;
  };

  const operation = Array.isArray(row.buffer_publish_operations)
    ? row.buffer_publish_operations[0]
    : row.buffer_publish_operations;

  if (!operation) {
    throw new AppError("That post is no longer available.", "NOT_FOUND", 404);
  }

  return {
    attemptId: row.id,
    operationId: operation.id,
    channelId: row.channel_id,
    bufferPostId: row.buffer_post_id,
    mode: operation.mode,
    scheduledAt: operation.scheduled_at,
  };
}

async function deleteOwnedAttempt(attempt: OwnedSucceededAttempt) {
  const supabase = createAdminSupabaseClient();
  const { error: deleteAttemptError } = await supabase
    .from("buffer_publish_channel_attempts")
    .delete()
    .eq("id", attempt.attemptId);

  if (deleteAttemptError) {
    logServerError(deleteAttemptError, "bufferPublish.deleteAttempt");
    throw new AppError("Unable to remove that post.", "INTERNAL", 500);
  }

  const { data: remaining, error: remainingError } = await supabase
    .from("buffer_publish_channel_attempts")
    .select("id")
    .eq("operation_id", attempt.operationId)
    .limit(1);

  if (remainingError) {
    logServerError(remainingError, "bufferPublish.deleteAttempt");
    throw new AppError("Unable to remove that post.", "INTERNAL", 500);
  }

  if ((remaining ?? []).length === 0) {
    const { error: deleteOperationError } = await supabase
      .from("buffer_publish_operations")
      .delete()
      .eq("id", attempt.operationId);

    if (deleteOperationError) {
      logServerError(deleteOperationError, "bufferPublish.deleteOperation");
      throw new AppError("Unable to remove that post.", "INTERNAL", 500);
    }
  }

  return {
    attemptId: attempt.attemptId,
    channelId: attempt.channelId,
  };
}

export async function removeSucceededBufferPublish(
  userId: string,
  attemptId: string,
) {
  const attempt = await readOwnedSucceededAttempt(userId, attemptId);
  return deleteOwnedAttempt(attempt);
}

export async function cancelScheduledBufferPublish(
  userId: string,
  attemptId: string,
) {
  const attempt = await readOwnedSucceededAttempt(userId, attemptId);

  if (
    !isCancellableScheduledPublish({
      mode: attempt.mode,
      scheduledAt: attempt.scheduledAt,
      bufferPostId: attempt.bufferPostId,
    })
  ) {
    throw new AppError(
      "Only future scheduled posts can be cancelled on Buffer.",
      "VALIDATION",
      400,
    );
  }

  const bufferPostId = attempt.bufferPostId!;

  await withFreshBufferToken(userId, async (accessToken) => {
    await deleteBufferPost(accessToken, bufferPostId);
  });

  return deleteOwnedAttempt(attempt);
}
