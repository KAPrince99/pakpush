import "server-only";

import { createBufferPost, deleteBufferPost } from "@/lib/buffer/client";
import { isCancellableScheduledPublish } from "@/lib/buffer/media-posts-delete";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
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
import {
  isBufferScheduleInPast,
  publishBufferPostInputSchema,
} from "@/schemas/buffer/buffer.schema";
import { publishPreparedBufferPostsStructuralSchema } from "@/schemas/buffer/prepared-content.schema";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import { createUiActor } from "@/services/actors";
import {
  claimBufferPublishRequest,
  fingerprintCancelPublishInput,
  fingerprintPreparedPublishInput,
  markBufferPublishRequestFailed,
  markBufferPublishRequestSucceeded,
} from "@/services/buffer/buffer-publish-requests.service";
import {
  listBufferChannels,
  withFreshBufferToken,
} from "@/services/buffer/buffer-post.service";
import { ensureInstagramExportImageUrls } from "@/services/buffer/instagram-feed-images.service";
import type {
  PreparedBufferPublishResult,
  SavedBufferPublish,
  SavedBufferPublishChannel,
} from "@/types/buffer-publish";
import type {
  SucceededBufferPublish,
  SucceededBufferPublishesPage,
} from "@/types/buffer-publish-history";
import type { Json } from "@/types/database";

export type {
  PreparedBufferPublishResult,
  SavedBufferPublish,
  SavedBufferPublishChannel,
} from "@/types/buffer-publish";

export type {
  SucceededBufferPublish,
  SucceededBufferPublishesPage,
} from "@/types/buffer-publish-history";

type AttemptStatus =
  | "pending"
  | "sending"
  | "succeeded"
  | "failed"
  | "unknown";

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
  status: AttemptStatus;
  buffer_post_id: string | null;
  error_message: string | null;
  hidden_at?: string | null;
  cancelled_at?: string | null;
};

function toChannel(row: AttemptRow): SavedBufferPublishChannel {
  return {
    id: row.id,
    channelId: row.channel_id,
    status: row.status === "sending" ? "pending" : row.status,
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

async function insertBufferPublish(
  userId: string,
  input: PublishInput,
  requestId?: string,
) {
  const supabase = createAdminSupabaseClient();
  const scheduledAt =
    input.mode === "schedule" && input.scheduledAt
      ? new Date(input.scheduledAt).toISOString()
      : null;
  const { data: created, error: createError } = await supabase
    .from("buffer_publish_operations")
    .insert({
      user_id: userId,
      request_id: requestId ?? null,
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

export async function saveBufferPublish(
  userId: string,
  input: unknown,
  requestId?: string,
) {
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

    if (requestId) {
      const supabase = createAdminSupabaseClient();
      const { error: linkError } = await supabase
        .from("buffer_publish_operations")
        .update({ request_id: requestId })
        .eq("id", reuse.id)
        .eq("user_id", userId);

      if (linkError) {
        logServerError(linkError, "bufferPublish.linkRequest");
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

  return insertBufferPublish(userId, parsed, requestId);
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

async function claimSendingAttempt(rowId: string): Promise<boolean> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_channel_attempts")
    .update({ status: "sending" })
    .eq("id", rowId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPublish.claimSending");
    return false;
  }

  return Boolean(data);
}

async function writeChannelResult(
  rowId: string,
  result: {
    status: "succeeded" | "failed" | "unknown";
    bufferPostId: string | null;
    errorMessage: string | null;
  },
  fromStatuses: readonly AttemptStatus[] = ["sending"],
) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_channel_attempts")
    .update({
      status: result.status,
      buffer_post_id: result.bufferPostId,
      error_message: result.errorMessage,
    })
    .eq("id", rowId)
    .in("status", [...fromStatuses])
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPublish.send");
    return false;
  }

  return Boolean(data);
}

async function markSendingAttemptsUnknownForRequest(requestId: string) {
  const supabase = createAdminSupabaseClient();
  const { data: operations, error: operationsError } = await supabase
    .from("buffer_publish_operations")
    .select("id")
    .eq("request_id", requestId);

  if (operationsError) {
    logServerError(operationsError, "bufferPublish.resetSending");
    return;
  }

  const operationIds = (operations ?? []).map((row) => row.id);
  if (operationIds.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("buffer_publish_channel_attempts")
    .update({
      status: "unknown",
      buffer_post_id: null,
      error_message: BUFFER_PUBLISH_UNKNOWN_MESSAGE,
    })
    .in("operation_id", operationIds)
    .eq("status", "sending");

  if (error) {
    logServerError(error, "bufferPublish.resetSending");
  }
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

  const attemptRows = (attemptData ?? []) as AttemptRow[];
  const channels = attemptRows.map(toChannel);
  const pending = pendingPublishChannels(
    attemptRows
      .filter((row) => row.status === "pending")
      .map(toChannel),
  );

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
        const claimed = await claimSendingAttempt(channel.id);
        if (!claimed) {
          // Never return bare "pending" here — the UI treats no-failed as success.
          const failed = {
            status: "failed" as const,
            bufferPostId: null,
            errorMessage:
              "Unable to start sending this post. Apply the latest Buffer migration and try again.",
          };
          await writeChannelResult(channel.id, failed, ["pending", "sending"]);
          return { ...channel, ...failed };
        }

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

function parsePreparedPublishResult(result: Json): PreparedBufferPublishResult {
  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result) ||
    !("mode" in result) ||
    !("channels" in result)
  ) {
    throw new AppError("Stored publish result is invalid.", "INTERNAL", 500);
  }
  return result as unknown as PreparedBufferPublishResult;
}

function assertScheduleEligible(
  posts: Array<{ mode: "now" | "schedule"; scheduledAt?: string }>,
) {
  for (const post of posts) {
    if (post.mode !== "schedule") {
      continue;
    }
    if (!post.scheduledAt || isBufferScheduleInPast("schedule", post.scheduledAt)) {
      throw AppError.validation("Choose a future time.");
    }
  }
}

/**
 * Publish prepared posts: one Buffer operation per channel.
 * Deliberate re-posts of the same images always send again (new op after prior success).
 * Failed/unknown attempts on an existing op are still retried via saveBufferPublish reuse.
 */
export async function publishPreparedBufferPostsForActor(
  actor: Actor,
  input: unknown,
  idempotencyKey: string,
): Promise<PreparedBufferPublishResult> {
  const parsed = publishPreparedBufferPostsStructuralSchema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message ?? "Check the post and try again.",
      "VALIDATION",
      400,
    );
  }

  const fingerprint = fingerprintPreparedPublishInput(parsed.data);
  const claim = await claimBufferPublishRequest({
    actor,
    idempotencyKey,
    kind: "publish",
    inputFingerprint: fingerprint,
  });

  if (claim.kind === "replay") {
    return parsePreparedPublishResult(claim.result);
  }

  const requestId = claim.request.id;

  try {
    assertScheduleEligible(parsed.data.posts);

    let connectedIds: Set<string> | null = null;
    try {
      const connected = await listBufferChannels(actor.userId, { force: true });
      connectedIds = new Set(connected.map((channel) => channel.id));
    } catch (error) {
      const failed = parsed.data.posts.map((post) =>
        channelPublishFailure(post.channelId, error),
      );
      const result: PreparedBufferPublishResult = {
        mode: parsed.data.posts.some((post) => post.mode === "schedule")
          ? "schedule"
          : "now",
        channels: failed,
      };
      await markBufferPublishRequestSucceeded({
        requestId,
        result: result as unknown as Json,
      });
      return result;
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
        const saved = await saveBufferPublish(
          actor.userId,
          {
            caption: post.caption,
            channelIds: [post.channelId],
            imageUrls: post.imageUrls,
            format: post.format,
            mode: post.mode,
            scheduledAt: post.scheduledAt,
          },
          requestId,
        );
        const sent = await sendPendingBufferPublish(actor.userId, saved.id);
        channels.push(...sent.channels);
      } catch (error) {
        channels.push(channelPublishFailure(post.channelId, error));
      }
    }

    const result: PreparedBufferPublishResult = { mode: resultMode, channels };
    await markBufferPublishRequestSucceeded({
      requestId,
      result: result as unknown as Json,
    });
    return result;
  } catch (error) {
    const safe = toSafeError(error);
    await markSendingAttemptsUnknownForRequest(requestId);
    try {
      await markBufferPublishRequestFailed({
        requestId,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original publish error for the client.
    }
    throw error;
  }
}

/** @deprecated Prefer publishPreparedBufferPostsForActor with a stable Idempotency-Key. */
export async function publishPreparedBufferPosts(
  userId: string,
  input: unknown,
  idempotencyKey = crypto.randomUUID(),
): Promise<PreparedBufferPublishResult> {
  return publishPreparedBufferPostsForActor(
    createUiActor(userId),
    input,
    idempotencyKey,
  );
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
    .is("hidden_at", null)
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
  hiddenAt: string | null;
  cancelledAt: string | null;
};

async function readOwnedSucceededAttempt(
  userId: string,
  attemptId: string,
  options: { includeHidden?: boolean } = {},
): Promise<OwnedSucceededAttempt> {
  const supabase = createAdminSupabaseClient();
  let query = supabase
    .from("buffer_publish_channel_attempts")
    .select(
      `
      id,
      operation_id,
      channel_id,
      status,
      buffer_post_id,
      hidden_at,
      cancelled_at,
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
    .eq("buffer_publish_operations.user_id", userId);

  if (!options.includeHidden) {
    query = query.is("hidden_at", null);
  }

  const { data, error } = await query.maybeSingle();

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
    hidden_at: string | null;
    cancelled_at: string | null;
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
    hiddenAt: row.hidden_at,
    cancelledAt: row.cancelled_at,
  };
}

async function hideOwnedAttempt(
  attempt: OwnedSucceededAttempt,
  options: { cancelled?: boolean } = {},
) {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("buffer_publish_channel_attempts")
    .update({
      hidden_at: now,
      ...(options.cancelled ? { cancelled_at: now } : {}),
    })
    .eq("id", attempt.attemptId)
    .is("hidden_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPublish.hideAttempt");
    throw new AppError("Unable to remove that post.", "INTERNAL", 500);
  }

  if (!data && !attempt.hiddenAt) {
    throw new AppError("That post is no longer available.", "NOT_FOUND", 404);
  }

  return {
    attemptId: attempt.attemptId,
    channelId: attempt.channelId,
  };
}

export async function removeSucceededBufferPublishForActor(
  actor: Actor,
  attemptId: string,
) {
  const attempt = await readOwnedSucceededAttempt(actor.userId, attemptId);
  return hideOwnedAttempt(attempt);
}

export async function removeSucceededBufferPublish(
  userId: string,
  attemptId: string,
) {
  return removeSucceededBufferPublishForActor(createUiActor(userId), attemptId);
}

function parseCancelResult(result: Json): {
  attemptId: string;
  channelId: string;
} {
  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result) ||
    !("attemptId" in result) ||
    !("channelId" in result)
  ) {
    throw new AppError("Stored cancel result is invalid.", "INTERNAL", 500);
  }
  return result as { attemptId: string; channelId: string };
}

export async function cancelScheduledBufferPublishForActor(
  actor: Actor,
  attemptId: string,
  idempotencyKey: string,
) {
  const fingerprint = fingerprintCancelPublishInput(attemptId);
  const claim = await claimBufferPublishRequest({
    actor,
    idempotencyKey,
    kind: "cancel",
    inputFingerprint: fingerprint,
  });

  if (claim.kind === "replay") {
    return parseCancelResult(claim.result);
  }

  const requestId = claim.request.id;

  try {
    const attempt = await readOwnedSucceededAttempt(actor.userId, attemptId, {
      includeHidden: true,
    });

    if (attempt.cancelledAt) {
      const result = {
        attemptId: attempt.attemptId,
        channelId: attempt.channelId,
      };
      await markBufferPublishRequestSucceeded({
        requestId,
        result: result as unknown as Json,
      });
      return result;
    }

    if (attempt.hiddenAt) {
      throw AppError.validation("That post is no longer available.");
    }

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

    await withFreshBufferToken(actor.userId, async (accessToken) => {
      await deleteBufferPost(accessToken, bufferPostId);
    });

    const result = await hideOwnedAttempt(attempt, { cancelled: true });
    await markBufferPublishRequestSucceeded({
      requestId,
      result: result as unknown as Json,
    });
    return result;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markBufferPublishRequestFailed({
        requestId,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original cancel error for the client.
    }
    throw error;
  }
}

/** @deprecated Prefer cancelScheduledBufferPublishForActor with a stable Idempotency-Key. */
export async function cancelScheduledBufferPublish(
  userId: string,
  attemptId: string,
  idempotencyKey = crypto.randomUUID(),
) {
  return cancelScheduledBufferPublishForActor(
    createUiActor(userId),
    attemptId,
    idempotencyKey,
  );
}
