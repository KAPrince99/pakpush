import { z } from "zod";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import {
  BUFFER_POST_IMAGE_LIMIT,
  BUFFER_STORY_IMAGE_LIMIT,
  bufferPublishImageKey,
} from "@/lib/buffer/image-assets";

export const bufferTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.coerce.number().int().positive(),
  token_type: z.string().min(1),
});

export const bufferAccountResponseSchema = z.object({
  data: z.object({
    account: z.object({
      id: z.union([z.string().min(1), z.number().int()]).transform(String),
    }),
  }),
});

export const saveBufferConnectionInputSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.string().min(1),
  bufferAccountId: z.string().min(1),
});

export const bufferAuthorizationCodeSchema = z.string().min(1);

const PRIVATE_IMAGE_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
]);

export function isPublicImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !PRIVATE_IMAGE_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

export const bufferChannelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  service: z.string().min(1),
  organizationName: z.string().min(1),
  avatar: z.string().optional().nullable(),
});

export const bufferOrganizationsResponseSchema = z.object({
  data: z.object({
    account: z.object({
      organizations: z.array(
        z.object({
          id: z.union([z.string().min(1), z.number().int()]).transform(String),
          name: z.string().min(1),
        }),
      ),
    }),
  }),
});

export const bufferChannelsResponseSchema = z.object({
  data: z.object({
    channels: z.array(
      z.object({
        id: z.union([z.string().min(1), z.number().int()]).transform(String),
        name: z.string().min(1),
        service: z.string().min(1),
        avatar: z.string().optional().nullable(),
      }),
    ),
  }),
});

export const bufferCreatePostResponseSchema = z.object({
  data: z.object({
    createPost: z.union([
      z.object({
        post: z.object({
          id: z.union([z.string().min(1), z.number().int()]).transform(String),
          dueAt: z.string().nullable().optional(),
          assets: z
            .array(
              z.object({
                id: z
                  .union([z.string().min(1), z.number().int()])
                  .nullish()
                  .transform((value) => (value == null ? null : String(value))),
              }),
            )
            .nullish(),
        }),
      }),
      z.object({
        message: z.string().min(1),
      }),
    ]),
  }),
});

export const bufferDeletePostResponseSchema = z.object({
  data: z.object({
    deletePost: z.union([
      z.object({
        id: z.union([z.string().min(1), z.number().int()]).transform(String),
      }),
      z.object({
        message: z.string().min(1),
      }),
    ]),
  }),
});

const bufferImageUrlsSchema = z
  .array(z.string().refine(isPublicImageUrl, "Buffer needs a public image link."))
  .min(1, "Buffer needs a public image link.")
  .max(BUFFER_POST_IMAGE_LIMIT, "A post can include up to 20 photos.");

export type BufferPublishMode = "now" | "schedule";

function requireScheduleTime(
  value: { mode: BufferPublishMode; scheduledAt?: string },
  context: z.RefinementCtx,
) {
  if (value.mode !== "schedule") {
    return;
  }

  if (!value.scheduledAt || Number.isNaN(Date.parse(value.scheduledAt))) {
    context.addIssue({
      code: "custom",
      path: ["scheduledAt"],
      message: "Choose a time.",
    });
    return;
  }

  if (Date.parse(value.scheduledAt) <= Date.now()) {
    context.addIssue({
      code: "custom",
      path: ["scheduledAt"],
      message: "Choose a future time.",
    });
  }
}

export function isBufferScheduleInPast(
  mode: BufferPublishMode,
  scheduledAt: string,
) {
  if (mode !== "schedule" || !scheduledAt) {
    return false;
  }

  const time = Date.parse(scheduledAt);
  return !Number.isNaN(time) && time <= Date.now();
}

export const queueBufferPostInputSchema = z
  .object({
    caption: z
      .string()
      .trim()
      .max(BUFFER_CAPTION_MAX_LENGTH, "Caption is too long."),
    channelId: z.string().min(1, "Choose a channel."),
    imageUrls: bufferImageUrlsSchema,
    mode: z.enum(["now", "schedule"]),
    scheduledAt: z.string().optional(),
  })
  .superRefine(requireScheduleTime);

export const publishBufferPostInputSchema = z
  .object({
    caption: z
      .string()
      .trim()
      .max(BUFFER_CAPTION_MAX_LENGTH, "Caption is too long."),
    channelIds: z.array(z.string().min(1)).min(1, "Choose a channel."),
    imageUrls: bufferImageUrlsSchema,
    format: z.enum(["post", "story"]).default("post"),
    mode: z.enum(["now", "schedule"]),
    scheduledAt: z.string().optional(),
  })
  .superRefine((value, context) => {
    requireScheduleTime(value, context);

    if (new Set(value.channelIds).size !== value.channelIds.length) {
      context.addIssue({
        code: "custom",
        path: ["channelIds"],
        message: "Choose each channel once.",
      });
    }

    if (
      value.format === "story" &&
      value.imageUrls.length > BUFFER_STORY_IMAGE_LIMIT
    ) {
      context.addIssue({
        code: "custom",
        path: ["imageUrls"],
        message: "A story can include up to 10 photos.",
      });
    }
  })
  .transform((value) => ({
    ...value,
    imageKey: bufferPublishImageKey(value.imageUrls, {
      ...(value.channelIds.length === 1
        ? { channelId: value.channelIds[0] }
        : {}),
      format: value.format,
    }),
  }));

export type BufferChannel = z.infer<typeof bufferChannelSchema>;
export type QueueBufferPostInput = z.infer<typeof queueBufferPostInputSchema>;
export type PublishBufferPostInput = z.infer<typeof publishBufferPostInputSchema>;

export type BufferTokenResponse = z.infer<typeof bufferTokenResponseSchema>;
export type SaveBufferConnectionInput = z.infer<
  typeof saveBufferConnectionInputSchema
>;
