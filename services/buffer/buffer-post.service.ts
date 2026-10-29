import "server-only";

import {
  BufferHttpError,
  createBufferPost,
  listBufferChannelsForOrganization,
  listBufferOrganizations,
  refreshBufferAccessToken,
} from "@/lib/buffer/client";
import { AppError } from "@/lib/errors";
import { resolveBufferQueue } from "@/lib/buffer/post-guard";
import {
  queueBufferPostInputSchema,
  type BufferChannel,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";
import {
  completeBufferPostAttempt,
  insertBufferPostAttempt,
  readBufferPostAttempt,
  releaseBufferPostAttempt,
} from "@/services/buffer/buffer-post-attempt.service";
import {
  readBufferConnectionTokens,
  replaceBufferConnectionTokens,
} from "@/services/buffer/buffer-connection.service";

const REFRESH_WINDOW_MS = 60_000;

async function accessTokenForUser(userId: string) {
  const stored = await readBufferConnectionTokens(userId);

  if (!stored) {
    throw new AppError("Connect Buffer again.", "UNAUTHORIZED", 401);
  }

  const expiresAt = new Date(stored.expires_at).getTime();

  if (expiresAt > Date.now() + REFRESH_WINDOW_MS) {
    return stored.access_token;
  }

  try {
    const refreshed = await refreshBufferAccessToken(stored.refresh_token);
    await replaceBufferConnectionTokens(userId, refreshed);
    return refreshed.access_token;
  } catch (error) {
    if (error instanceof BufferHttpError) {
      throw new AppError("Connect Buffer again.", "UNAUTHORIZED", 401);
    }

    throw error;
  }
}

async function withFreshBufferToken<T>(
  userId: string,
  request: (accessToken: string) => Promise<T>,
) {
  const accessToken = await accessTokenForUser(userId);

  try {
    return await request(accessToken);
  } catch (error) {
    if (!(error instanceof BufferHttpError) || error.status !== 401) {
      throw error;
    }
  }

  const stored = await readBufferConnectionTokens(userId);

  if (!stored) {
    throw new AppError("Connect Buffer again.", "UNAUTHORIZED", 401);
  }

  try {
    const refreshed = await refreshBufferAccessToken(stored.refresh_token);
    await replaceBufferConnectionTokens(userId, refreshed);
    return await request(refreshed.access_token);
  } catch (error) {
    if (error instanceof BufferHttpError) {
      throw new AppError("Connect Buffer again.", "UNAUTHORIZED", 401);
    }

    throw error;
  }
}

export async function listBufferChannels(userId: string): Promise<BufferChannel[]> {
  return withFreshBufferToken(userId, async (accessToken) => {
    const organizations = await listBufferOrganizations(accessToken);
    const groups = await Promise.all(
      organizations.map(async (organization) => {
        const channels = await listBufferChannelsForOrganization(
          accessToken,
          organization.id,
        );

        return channels.map((channel) => ({
          ...channel,
          organizationName: organization.name,
        }));
      }),
    );

    return groups.flat();
  });
}

export async function queueBufferPost(userId: string, input: QueueBufferPostInput) {
  const parsed = queueBufferPostInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message ?? "Check the post and try again.",
      "VALIDATION",
      400,
    );
  }

  const scheduledAt =
    parsed.data.mode === "schedule" && parsed.data.scheduledAt
      ? new Date(parsed.data.scheduledAt).toISOString()
      : undefined;
  const existing = await readBufferPostAttempt(userId, parsed.data.attemptId);
  const channelIds = existing
    ? []
    : (await listBufferChannels(userId)).map((channel) => channel.id);
  const resolution = resolveBufferQueue({
    channelId: parsed.data.channelId,
    channelIds,
    existing,
  });

  if (resolution.type === "replay") {
    return { id: resolution.id, dueAt: resolution.dueAt };
  }

  if (resolution.type === "pending") {
    throw new AppError("That post is already being sent.", "CONFLICT", 409);
  }

  if (resolution.type === "reject-channel") {
    throw new AppError("Choose a connected channel.", "VALIDATION", 400);
  }

  const inserted = await insertBufferPostAttempt(userId, parsed.data.attemptId);

  if (inserted.type === "replay") {
    return { id: inserted.id, dueAt: inserted.dueAt };
  }

  if (inserted.type === "pending") {
    throw new AppError("That post is already being sent.", "CONFLICT", 409);
  }

  if (inserted.type === "reject-channel") {
    throw new AppError("Choose a connected channel.", "VALIDATION", 400);
  }

  try {
    const result = await withFreshBufferToken(userId, (accessToken) =>
      createBufferPost(accessToken, { ...parsed.data, scheduledAt }),
    );
    await completeBufferPostAttempt(userId, parsed.data.attemptId, result);
    return result;
  } catch (error) {
    if (error instanceof AppError && error.code === "VALIDATION") {
      await releaseBufferPostAttempt(userId, parsed.data.attemptId);
    }

    throw error;
  }
}
