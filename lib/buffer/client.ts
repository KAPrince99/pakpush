import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { serverEnv } from "@/lib/env/server";
import {
  bufferImageAssets,
  bufferKeptEveryImage,
  bufferPostMetadata,
} from "@/lib/buffer/image-assets";
import { BUFFER_API_URL, BUFFER_TOKEN_URL } from "@/lib/buffer/oauth";
import {
  bufferAccountResponseSchema,
  bufferChannelsResponseSchema,
  bufferCreatePostResponseSchema,
  bufferDeletePostResponseSchema,
  bufferOrganizationsResponseSchema,
  bufferTokenResponseSchema,
  type BufferTokenResponse,
} from "@/schemas/buffer/buffer.schema";

function requireBufferOAuthConfig() {
  const clientId = serverEnv.BUFFER_CLIENT_ID;
  const clientSecret = serverEnv.BUFFER_CLIENT_SECRET;
  const redirectUri = serverEnv.BUFFER_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new AppError("Buffer is not configured.", "INTERNAL", 500);
  }

  return { clientId, clientSecret, redirectUri };
}

function readOAuthErrorCode(body: unknown) {
  if (!body || typeof body !== "object" || !("error" in body)) {
    return undefined;
  }

  return typeof body.error === "string" ? body.error : undefined;
}

export function getBufferOAuthConfig() {
  return requireBufferOAuthConfig();
}

export async function exchangeBufferAuthorizationCode(input: {
  code: string;
  codeVerifier: string;
}): Promise<BufferTokenResponse> {
  const config = requireBufferOAuthConfig();
  const response = await fetch(BUFFER_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "authorization_code",
      code: input.code,
      redirect_uri: config.redirectUri,
      code_verifier: input.codeVerifier,
    }),
    cache: "no-store",
  });

  const body: unknown = await response.json().catch(() => null);
  const parsed = bufferTokenResponseSchema.safeParse(body);

  if (!response.ok || !parsed.success) {
    logServerError(
      { status: response.status, error: readOAuthErrorCode(body) },
      "buffer.exchangeCode",
    );
    throw new AppError("Buffer authorization failed.", "INTERNAL", 500);
  }

  return parsed.data;
}

export async function getBufferAccountId(accessToken: string) {
  const response = await fetch(BUFFER_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: "{ account { id } }",
    }),
    cache: "no-store",
  });

  const body: unknown = await response.json().catch(() => null);
  const parsed = bufferAccountResponseSchema.safeParse(body);

  if (!response.ok || !parsed.success) {
    logServerError({ status: response.status }, "buffer.account");
    throw new AppError("Buffer account could not be loaded.", "INTERNAL", 500);
  }

  return parsed.data.data.account.id;
}

export class BufferHttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super("Buffer request failed.");
    this.name = "BufferHttpError";
    this.status = status;
  }
}

function isBufferNetworkError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  const cause =
    "cause" in error && error.cause instanceof Error ? error.cause : null;
  const causeCode =
    cause && "code" in cause && typeof cause.code === "string"
      ? cause.code
      : "";
  const causeName = cause?.name ?? "";

  return (
    message.includes("fetch failed") ||
    message.includes("timeout") ||
    message.includes("network") ||
    causeCode.includes("TIMEOUT") ||
    causeCode.includes("CONNECT") ||
    causeName.includes("Timeout")
  );
}

async function bufferGraphql(accessToken: string, query: string, variables?: object) {
  let response: Response;

  try {
    response = await fetch(BUFFER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    logServerError(error, "buffer.graphql");
    if (isBufferNetworkError(error)) {
      throw new AppError(
        "Buffer didn't respond. Check your connection and try again.",
        "INTERNAL",
        503,
      );
    }
    throw new AppError("Buffer could not complete that request.", "INTERNAL", 500);
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    logServerError({ status: response.status }, "buffer.graphql");
    if (response.status === 429) {
      throw new AppError(
        "Buffer is rate limiting requests. Wait a moment and try again.",
        "INTERNAL",
        429,
      );
    }
    throw new BufferHttpError(response.status);
  }

  if (
    body &&
    typeof body === "object" &&
    "errors" in body &&
    Array.isArray(body.errors) &&
    body.errors.length > 0
  ) {
    logServerError({ status: response.status }, "buffer.graphql");
    throw new AppError("Buffer could not complete that request.", "INTERNAL", 500);
  }

  return body;
}

export async function refreshBufferAccessToken(refreshToken: string) {
  const config = requireBufferOAuthConfig();
  const response = await fetch(BUFFER_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => null);
  const parsed = bufferTokenResponseSchema.safeParse(body);

  if (!response.ok || !parsed.success) {
    logServerError(
      { status: response.status, error: readOAuthErrorCode(body) },
      "buffer.refresh",
    );
    throw new BufferHttpError(response.status || 401);
  }

  return parsed.data;
}

export async function listBufferOrganizations(accessToken: string) {
  const body = await bufferGraphql(
    accessToken,
    `query BufferOrganizations {
      account { organizations { id name } }
    }`,
  );
  const parsed = bufferOrganizationsResponseSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError("Buffer channels could not be loaded.", "INTERNAL", 500);
  }

  return parsed.data.data.account.organizations;
}

export async function listBufferChannelsForOrganization(
  accessToken: string,
  organizationId: string,
) {
  const body = await bufferGraphql(
    accessToken,
    `query BufferChannels($organizationId: OrganizationId!) {
      channels(input: { organizationId: $organizationId }) {
        id
        name
        service
        avatar
      }
    }`,
    { organizationId },
  );
  const parsed = bufferChannelsResponseSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError("Buffer channels could not be loaded.", "INTERNAL", 500);
  }

  return parsed.data.data.channels;
}

export async function createBufferPost(
  accessToken: string,
  input: {
    caption: string;
    channelId: string;
    imageUrls: string[];
    mode: "now" | "schedule";
    scheduledAt?: string;
    service?: string;
    format?: "post" | "story";
  },
) {
  const metadata = bufferPostMetadata(
    input.service ?? "",
    input.format === "story" ? "story" : "post",
  );
  const body = await bufferGraphql(
    accessToken,
    `mutation CreateBufferPost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess { post { id dueAt assets { id } } }
        ... on MutationError { message }
      }
    }`,
    {
      input: {
        text: input.caption,
        channelId: input.channelId,
        schedulingType: "automatic",
        needsApproval: false,
        mode: input.mode === "schedule" ? "customScheduled" : "shareNow",
        ...(input.mode === "schedule" ? { dueAt: input.scheduledAt } : {}),
        ...(metadata ? { metadata } : {}),
        assets: bufferImageAssets(input.imageUrls),
      },
    },
  );
  const parsed = bufferCreatePostResponseSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError(
      input.mode === "schedule"
        ? "Buffer could not schedule that post."
        : "Buffer could not post that.",
      "INTERNAL",
      500,
    );
  }

  const result = parsed.data.data.createPost;

  if ("message" in result) {
    throw new AppError(result.message.slice(0, 200), "VALIDATION", 400);
  }

  // Buffer already created the post. Some channels (notably Instagram) may
  // return an empty assets list even when the post is live — do not fail the
  // channel after a successful create, or the UI reports a false failure.
  if (
    !bufferKeptEveryImage({
      sent: input.imageUrls.length,
      attached: result.post.assets?.length ?? null,
    })
  ) {
    logServerError(
      {
        postId: result.post.id,
        sent: input.imageUrls.length,
        attached: result.post.assets?.length ?? null,
        service: input.service ?? null,
      },
      "buffer.createPost.assetsMismatch",
    );
  }

  return {
    id: result.post.id,
    dueAt: result.post.dueAt ?? null,
  };
}

export async function deleteBufferPost(accessToken: string, postId: string) {
  const body = await bufferGraphql(
    accessToken,
    `mutation DeleteBufferPost($input: DeletePostInput!) {
      deletePost(input: $input) {
        ... on DeletePostSuccess { id }
        ... on MutationError { message }
      }
    }`,
    { input: { id: postId } },
  );
  const parsed = bufferDeletePostResponseSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError("Buffer could not delete that post.", "INTERNAL", 500);
  }

  const result = parsed.data.data.deletePost;

  if ("message" in result) {
    throw new AppError(result.message.slice(0, 200), "VALIDATION", 400);
  }

  return { id: result.id };
}
