import { z } from "zod";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { BUFFER_POST_IMAGE_LIMIT } from "@/lib/buffer/image-assets";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";

export const prepareContentDraftChannelSchema = z.object({
  imageUrls: z
    .array(z.string())
    .max(BUFFER_POST_IMAGE_LIMIT, "A post can include up to 20 photos."),
  caption: z
    .string()
    .max(BUFFER_CAPTION_MAX_LENGTH, "Caption is too long."),
  format: z
    .enum(["post", "reel", "story"])
    .transform((value) => (value === "story" ? "story" : "post")),
  music: z.boolean(),
  firstComment: z.string().max(BUFFER_CAPTION_MAX_LENGTH, "First comment is too long."),
  collaborators: z.string().max(500, "Collaborators text is too long."),
  mode: z
    .enum(["now", "schedule", "queue"])
    .transform((value) => (value === "queue" ? "now" : value)),
  scheduledAt: z.string(),
});

export const prepareContentDraftChannelsSchema = z.record(
  z.string().min(1),
  prepareContentDraftChannelSchema,
);

function draftHasSaveableContent(value: {
  selectedChannelIds: string[];
  channels: Record<
    string,
    {
      imageUrls: string[];
      caption: string;
    }
  >;
}) {
  const entries =
    value.selectedChannelIds.length > 0
      ? value.selectedChannelIds.map((id) => value.channels[id]).filter(Boolean)
      : Object.values(value.channels);

  const hasImage = entries.some((channel) =>
    channel.imageUrls.some((url) => url.trim().length > 0),
  );
  const hasCaption = entries.some((channel) => channel.caption.trim().length > 0);

  return hasImage || hasCaption;
}

export const savePrepareContentDraftInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    selectedChannelIds: z.array(z.string().min(1)),
    editSeparately: z.boolean(),
    channels: prepareContentDraftChannelsSchema,
    productId: z.string().uuid().nullable().optional(),
  })
  .superRefine((value, context) => {
    if (!draftHasSaveableContent(value)) {
      context.addIssue({
        code: "custom",
        message: "Add an image or a caption before saving a draft.",
      });
    }

    for (const [channelId, channel] of Object.entries(value.channels)) {
      for (const [index, url] of channel.imageUrls.entries()) {
        if (!url.trim()) {
          context.addIssue({
            code: "custom",
            path: ["channels", channelId, "imageUrls", index],
            message: "Image link is empty.",
          });
          continue;
        }

        if (!isPublicImageUrl(url)) {
          context.addIssue({
            code: "custom",
            path: ["channels", channelId, "imageUrls", index],
            message: "Buffer needs a public image link.",
          });
        }
      }
    }
  });

export const prepareContentDraftSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  status: z.literal("draft"),
  createdAt: z.string(),
  updatedAt: z.string(),
  selectedChannelIds: z.array(z.string().min(1)),
  editSeparately: z.boolean(),
  channels: prepareContentDraftChannelsSchema,
  productId: z.string().uuid().nullable(),
});

export type PrepareContentDraftChannel = z.infer<
  typeof prepareContentDraftChannelSchema
>;
export type SavePrepareContentDraftInput = z.infer<
  typeof savePrepareContentDraftInputSchema
>;
export type PrepareContentDraft = z.infer<typeof prepareContentDraftSchema>;

export function canSavePrepareContentDraft(input: {
  selectedChannelIds: string[];
  channels: Record<string, { imageUrls: string[]; caption: string }>;
}) {
  return draftHasSaveableContent(input);
}
