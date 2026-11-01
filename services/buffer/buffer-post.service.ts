import "server-only";

import {
  BufferHttpError,
  listBufferChannelsForOrganization,
  listBufferOrganizations,
  refreshBufferAccessToken,
} from "@/lib/buffer/client";
import { AppError } from "@/lib/errors";
import { type BufferChannel } from "@/schemas/buffer/buffer.schema";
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

export async function withFreshBufferToken<T>(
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
