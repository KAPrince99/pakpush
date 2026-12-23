import "server-only";

import {
  exchangeBufferAuthorizationCode,
  getBufferAccountId,
} from "@/lib/buffer/client";
import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import {
  bufferAuthorizationCodeSchema,
  bufferChannelSchema,
  saveBufferConnectionInputSchema,
  type BufferChannel,
  type BufferTokenResponse,
  type SaveBufferConnectionInput,
} from "@/schemas/buffer/buffer.schema";
import type {
  BufferConnection,
  BufferConnectionInsert,
} from "@/types/buffer-connection";

const BUFFER_CONNECTION_COLUMNS =
  "id, user_id, buffer_account_id, expires_at, created_at, updated_at";

const BUFFER_CHANNELS_CACHE_COLUMNS = "channels, channels_fetched_at";

function toBufferConnection(row: {
  id: string;
  user_id: string;
  buffer_account_id: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}): BufferConnection {
  return row;
}

export type BufferChannelsCache = {
  channels: BufferChannel[];
  fetchedAt: string;
};

function parseCachedChannels(value: unknown): BufferChannel[] | null {
  const parsed = bufferChannelSchema.array().safeParse(value);
  return parsed.success ? parsed.data : null;
}

const BUFFER_TOKEN_COLUMNS = "access_token, refresh_token, expires_at";

export type BufferConnectionTokens = {
  access_token: string;
  refresh_token: string;
  expires_at: string;
};

export async function readBufferConnectionTokens(
  userId: string,
): Promise<BufferConnectionTokens | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_connections")
    .select(BUFFER_TOKEN_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferConnection.tokens");
    throw new AppError("Unable to load the Buffer connection.", "INTERNAL", 500);
  }

  return data;
}

export async function replaceBufferConnectionTokens(
  userId: string,
  tokens: BufferTokenResponse,
) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_connections")
    .update({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "bufferConnection.refresh");
    throw new AppError("Unable to save the Buffer connection.", "INTERNAL", 500);
  }
}

export async function hasBufferConnectionForActor(
  actor: Actor,
): Promise<boolean> {
  return hasBufferConnection(actor.userId);
}

export async function hasBufferConnection(userId: string): Promise<boolean> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_connections")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferConnection.has");
    throw new AppError("Unable to load the Buffer connection.", "INTERNAL", 500);
  }

  return data !== null;
}

export async function readBufferChannelsCache(
  userId: string,
): Promise<BufferChannelsCache | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_connections")
    .select(BUFFER_CHANNELS_CACHE_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    // Cache is best-effort (e.g. migration not applied yet). Fall through to live Buffer.
    logServerError(error, "bufferConnection.channelsCache");
    return null;
  }

  if (!data?.channels_fetched_at) {
    return null;
  }

  const channels = parseCachedChannels(data.channels);
  if (!channels) {
    return null;
  }

  return {
    channels,
    fetchedAt: data.channels_fetched_at,
  };
}

export async function writeBufferChannelsCache(
  userId: string,
  channels: BufferChannel[],
) {
  const supabase = createAdminSupabaseClient();
  const fetchedAt = new Date().toISOString();
  const { error } = await supabase
    .from("buffer_connections")
    .update({
      channels,
      channels_fetched_at: fetchedAt,
      updated_at: fetchedAt,
    })
    .eq("user_id", userId);

  if (error) {
    // Best-effort: still return live channels to the caller even if cache write fails.
    logServerError(error, "bufferConnection.writeChannelsCache");
  }
}

export async function clearBufferChannelsCache(userId: string) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_connections")
    .update({
      channels: [],
      channels_fetched_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "bufferConnection.clearChannelsCache");
    throw new AppError("Unable to clear Buffer channels.", "INTERNAL", 500);
  }
}

export async function saveBufferConnection(
  userId: string,
  input: SaveBufferConnectionInput,
): Promise<BufferConnection> {
  const parsed = saveBufferConnectionInputSchema.parse(input);
  const supabase = createAdminSupabaseClient();
  const payload: BufferConnectionInsert = {
    user_id: userId,
    access_token: parsed.accessToken,
    refresh_token: parsed.refreshToken,
    expires_at: parsed.expiresAt,
    buffer_account_id: parsed.bufferAccountId,
    // New/changed Buffer account — drop any previous channel snapshot.
    channels: [],
    channels_fetched_at: null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("buffer_connections")
    .upsert(payload, { onConflict: "user_id" })
    .select(BUFFER_CONNECTION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "bufferConnection.save");
    throw new AppError("Unable to save the Buffer connection.", "INTERNAL", 500);
  }

  return toBufferConnection(data);
}

export async function completeBufferConnection(
  userId: string,
  input: { code: string; codeVerifier: string },
): Promise<BufferConnection> {
  const code = bufferAuthorizationCodeSchema.parse(input.code);
  const codeVerifier = bufferAuthorizationCodeSchema.parse(input.codeVerifier);
  const tokens = await exchangeBufferAuthorizationCode({ code, codeVerifier });
  const bufferAccountId = await getBufferAccountId(tokens.access_token);

  return saveBufferConnection(userId, {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
    bufferAccountId,
  });
}
