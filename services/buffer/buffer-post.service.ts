import "server-only";

import {
  BufferHttpError,
  listBufferChannelsForOrganization,
  listBufferOrganizations,
  refreshBufferAccessToken,
} from "@/lib/buffer/client";
import { AppError } from "@/lib/errors";
import { type BufferChannel } from "@/schemas/buffer/buffer.schema";
import type { Actor } from "@/services/actors";
import {
  readBufferChannelsCache,
  readBufferConnectionTokens,
  replaceBufferConnectionTokens,
  writeBufferChannelsCache,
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

export async function withFreshBufferToken<T>(
  userId: string,
  request: (accessToken: string) => Promise<T>,
) {
  const accessToken = await accessTokenForUser(userId);

  try {
    return await request(accessToken);
  } catch (error) {
    if (error instanceof BufferHttpError && error.status === 429) {
      throw new AppError(
        "Buffer is rate limiting requests. Wait a moment and try again.",
        "INTERNAL",
        429,
      );
    }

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

export type ListBufferChannelsOptions = {
  /** When true, always hit Buffer and rewrite the DB cache. */
  force?: boolean;
};

async function fetchBufferChannelsLive(
  userId: string,
): Promise<BufferChannel[]> {
  const channels = await withFreshBufferToken(userId, async (accessToken) => {
    const organizations = await listBufferOrganizations(accessToken);
    const groups = await Promise.all(
      organizations.map(async (organization) => {
        const orgChannels = await listBufferChannelsForOrganization(
          accessToken,
          organization.id,
        );

        return orgChannels.map((channel) => ({
          ...channel,
          organizationName: organization.name,
        }));
      }),
    );

    return groups.flat();
  });

  await writeBufferChannelsCache(userId, channels);
  return channels;
}

export async function listBufferChannels(
  userId: string,
  options: ListBufferChannelsOptions = {},
): Promise<BufferChannel[]> {
  if (!options.force) {
    const cached = await readBufferChannelsCache(userId);
    if (cached) {
      return cached.channels;
    }
  }

  return fetchBufferChannelsLive(userId);
}

export async function listBufferChannelsForActor(
  actor: Actor,
  options: ListBufferChannelsOptions = {},
): Promise<BufferChannel[]> {
  return listBufferChannels(actor.userId, options);
}
