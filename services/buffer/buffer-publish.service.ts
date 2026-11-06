import "server-only";

import { createBufferPost } from "@/lib/buffer/client";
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
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  listBufferChannels,
  withFreshBufferToken,
} from "@/services/buffer/buffer-post.service";
import { ensureInstagramFeedImageUrls } from "@/services/buffer/instagram-feed-images.service";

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
  mode: "queue" | "schedule";
  scheduled_at: string | null;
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

async function readOperationsForPhotos(userId: string, imageKey: string) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_operations")
    .select("id, image_key, caption, mode, scheduled_at")
    .eq("user_id", userId)
    .eq("image_key", imageKey)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "bufferPublish.read");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const operations = (data ?? []) as OperationRow[];

  if (operations.length === 0) {
    return [];
  }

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

export type LatestBufferPublish = {
  id: string;
  imageKey: string;
  caption: string;
  mode: "queue" | "schedule";
  scheduledAt: string | null;
  channels: SavedBufferPublishChannel[];
};

export async function readLatestBufferPublish(
  userId: string,
  imageUrls: readonly string[],
) {
  const latest = latestPublishOperation(
    await readOperationsForPhotos(userId, bufferPublishImageKey(imageUrls)),
  );

  if (!latest) {
    return null;
  }

  return {
    id: latest.id,
    imageKey: latest.imageKey,
    caption: latest.caption,
    mode: latest.mode,
    scheduledAt: latest.scheduledAt,
    channels: latest.channels,
  } satisfies LatestBufferPublish;
}

type PublishInput = {
  caption: string;
  channelIds: string[];
  imageUrls: string[];
  imageKey: string;
  mode: "queue" | "schedule";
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

  const connected = await listBufferChannels(userId);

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
      mode: input.mode,
      scheduled_at: scheduledAt,
    })
    .select("id, image_key, caption, image_urls, mode, scheduled_at")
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
    const failedIds = retryablePublishChannels(reuse.channels)
      .filter((channel) => parsed.channelIds.includes(channel.channelId))
      .map((channel) => channel.id);

    if (failedIds.length > 0) {
      const supabase = createAdminSupabaseClient();
      const { error: retryError } = await supabase
        .from("buffer_publish_channel_attempts")
        .update({
          status: "pending",
          buffer_post_id: null,
          error_message: null,
        })
        .in("id", failedIds)
        .eq("status", "failed");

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
    throw new AppError("Queue this post before posting it again.", "VALIDATION", 400);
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
    .select("id, image_key, caption, image_urls, mode, scheduled_at")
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

  const connected = await listBufferChannels(userId);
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
          const imageUrls = isBufferInstagramService(service)
            ? await ensureInstagramFeedImageUrls({
                userId,
                operationId: operation.id,
                imageUrls: operation.image_urls,
              })
            : operation.image_urls;

          const post = await createBufferPost(accessToken, {
            caption: operation.caption,
            channelId: channel.channelId,
            imageUrls,
            mode: operation.mode,
            scheduledAt: operation.scheduled_at ?? undefined,
            service,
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
