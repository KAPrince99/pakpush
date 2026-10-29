import { z } from "zod";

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
        }),
      }),
      z.object({
        message: z.string().min(1),
      }),
    ]),
  }),
});

export const queueBufferPostInputSchema = z
  .object({
    caption: z.string().trim().max(2200, "Caption is too long."),
    channelId: z.string().min(1, "Choose a channel."),
    attemptId: z.string().uuid(),
    imageUrl: z
      .string()
      .refine(isPublicImageUrl, "Buffer needs a public image link."),
    mode: z.enum(["queue", "schedule"]),
    scheduledAt: z.string().optional(),
  })
  .superRefine((value, context) => {
    if (value.mode !== "schedule") {
      return;
    }

    if (!value.scheduledAt || Number.isNaN(Date.parse(value.scheduledAt))) {
      context.addIssue({
        code: "custom",
        path: ["scheduledAt"],
        message: "Choose a time.",
      });
    }
  });

export type BufferChannel = z.infer<typeof bufferChannelSchema>;
export type QueueBufferPostInput = z.infer<typeof queueBufferPostInputSchema>;

export type BufferTokenResponse = z.infer<typeof bufferTokenResponseSchema>;
export type SaveBufferConnectionInput = z.infer<
  typeof saveBufferConnectionInputSchema
>;
