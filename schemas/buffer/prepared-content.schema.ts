import { z } from "zod";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import {
  isBufferScheduleInPast,
  isPublicImageUrl,
} from "@/schemas/buffer/buffer.schema";
import {
  BUFFER_POST_IMAGE_LIMIT,
  BUFFER_STORY_IMAGE_LIMIT,
} from "@/lib/buffer/image-assets";

const preparedImageUrlsSchema = z
  .array(z.string().refine(isPublicImageUrl, "Buffer needs a public image link."))
  .min(1, "Buffer needs a public image link.")
  .max(BUFFER_POST_IMAGE_LIMIT, "A post can include up to 20 photos.");

/** Structural parse only — schedule-in-past is checked at run time, not on replay. */
export const preparedBufferPostStructuralSchema = z
  .object({
    channelId: z.string().min(1, "Choose a channel."),
    imageUrls: preparedImageUrlsSchema,
    caption: z
      .string()
      .trim()
      .max(BUFFER_CAPTION_MAX_LENGTH, "Caption is too long."),
    format: z.enum(["post", "story"]).default("post"),
    mode: z.enum(["now", "schedule"]),
    scheduledAt: z.string().optional(),
  })
  .superRefine((value, context) => {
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

export const preparedBufferPostSchema =
  preparedBufferPostStructuralSchema.superRefine((value, context) => {
    if (value.mode !== "schedule" || !value.scheduledAt) {
      return;
    }

    if (isBufferScheduleInPast("schedule", value.scheduledAt)) {
      context.addIssue({
        code: "custom",
        path: ["scheduledAt"],
        message: "Choose a future time.",
      });
    }
  });

function withUniqueChannels<T extends { posts: Array<{ channelId: string }> }>(
  schema: z.ZodType<T>,
) {
  return schema.superRefine((value, context) => {
    const ids = value.posts.map((post) => post.channelId);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["posts"],
        message: "Choose each channel once.",
      });
    }
  });
}

export const preparedContentStructuralSchema = withUniqueChannels(
  z.object({
    posts: z
      .array(preparedBufferPostStructuralSchema)
      .min(1, "Choose a channel."),
  }),
);

export const preparedContentSchema = withUniqueChannels(
  z.object({
    posts: z.array(preparedBufferPostSchema).min(1, "Choose a channel."),
  }),
);

export const publishPreparedBufferPostsInputSchema = preparedContentSchema;
export const publishPreparedBufferPostsStructuralSchema =
  preparedContentStructuralSchema;

export type PreparedBufferPost = z.infer<typeof preparedBufferPostSchema>;
export type PreparedContent = z.infer<typeof preparedContentSchema>;
export type PublishPreparedBufferPostsInput = z.infer<
  typeof publishPreparedBufferPostsInputSchema
>;
