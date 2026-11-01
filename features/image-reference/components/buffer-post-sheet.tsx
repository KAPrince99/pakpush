"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { BufferChannelPicker } from "@/features/image-reference/components/buffer-channel-picker";
import { BufferConnectedNotice } from "@/features/image-reference/components/buffer-connected-notice";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";
import { BufferPostCaption } from "@/features/image-reference/components/buffer-post-caption";
import { BufferPostClose } from "@/features/image-reference/components/buffer-post-close";
import { BufferPostFrame } from "@/features/image-reference/components/buffer-post-frame";
import { BufferPostPreview } from "@/features/image-reference/components/buffer-post-preview";
import { BufferPostSchedule } from "@/features/image-reference/components/buffer-post-schedule";
import { BufferPostTiming } from "@/features/image-reference/components/buffer-post-timing";
import { BufferReturnNotice } from "@/features/image-reference/components/buffer-return-notice";
import {
  bufferChannelAddedMessage,
  bufferChannelLabel,
} from "@/features/image-reference/lib/buffer-channel-label";
import { canPostBufferChannelsAgain } from "@/lib/buffer/publish-save";
import { bufferPublishChannelLine, bufferPublishResult } from "@/lib/buffer/publish-result";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useLatestBufferPublish } from "@/hooks/buffer/use-latest-buffer-publish";
import {
  usePostBufferPublishAgain,
  usePublishBufferPost,
} from "@/hooks/buffer/use-publish-buffer-post";
import {
  isPublicImageUrl,
  queueBufferPostInputSchema,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";

type BufferPostSheetProps = {
  imageUrls: string[];
  onClose: () => void;
};

export const BufferPostSheet = memo(function BufferPostSheet({
  imageUrls,
  onClose,
}: BufferPostSheetProps) {
  const channels = useBufferChannels(true);
  const latestPublish = useLatestBufferPublish(imageUrls);
  const publishPost = usePublishBufferPost();
  const postAgain = usePostBufferPublishAgain();
  const imageIsPublic = imageUrls.every(isPublicImageUrl);
  const form = useForm<QueueBufferPostInput>({
    resolver: zodResolver(queueBufferPostInputSchema),
    defaultValues: {
      caption: "",
      channelId: "",
      imageUrls,
      mode: "queue",
      scheduledAt: "",
    },
  });
  const mode = form.watch("mode");
  const channelOptions = useMemo(() => channels.data ?? [], [channels.data]);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [postError, setPostError] = useState<string | null>(null);
  const [postedMessage, setPostedMessage] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [pickingTime, setPickingTime] = useState(false);
  const scheduledAt = form.watch("scheduledAt") ?? "";

  const seenChannelIds = useRef(new Set<string>());
  const awaitingAddedChannels = useRef(false);
  const appliedPublishId = useRef<string | null>(null);
  const savedPublish = latestPublish.data ?? null;
  const canPostAgain = savedPublish
    ? canPostBufferChannelsAgain(savedPublish.channels)
    : false;
  const isSubmitting =
    form.formState.isSubmitting || publishPost.isPending || postAgain.isPending;
  const savedChannelLines = useMemo(() => {
    if (!savedPublish) {
      return [];
    }

    return savedPublish.channels.map((channel) => {
      const match = channelOptions.find((item) => item.id === channel.channelId);

      return {
        id: channel.channelId,
        text: bufferPublishChannelLine({
          label: match ? bufferChannelLabel(match) : "A channel",
          status: channel.status,
          errorMessage: channel.errorMessage,
          mode: savedPublish.mode,
        }),
      };
    });
  }, [channelOptions, savedPublish]);

  useEffect(() => {
    if (!savedPublish || appliedPublishId.current === savedPublish.id) {
      return;
    }

    appliedPublishId.current = savedPublish.id;
    form.reset({
      caption: savedPublish.caption,
      channelId: form.getValues("channelId") || savedPublish.channels[0]?.channelId || "",
      imageUrls,
      mode: savedPublish.mode,
      scheduledAt: savedPublish.scheduledAt ?? "",
    });
  }, [form, imageUrls, savedPublish]);

  useEffect(() => {
    const options = channels.data;

    if (!options?.length) {
      return;
    }

    const newcomers = options.filter(
      (channel) => !seenChannelIds.current.has(channel.id),
    );

    for (const channel of options) {
      seenChannelIds.current.add(channel.id);
    }

    if (newcomers.length === 0) {
      return;
    }

    const ids = newcomers.map((channel) => channel.id);

    setAddedIds((current) => [...current, ...ids]);
    setSelectedIds((current) => [...current, ...ids]);

    if (!form.getValues("channelId")) {
      form.setValue("channelId", ids[0] ?? "");
    }

    if (!awaitingAddedChannels.current) {
      return;
    }

    awaitingAddedChannels.current = false;
    const message = bufferChannelAddedMessage(newcomers.map(bufferChannelLabel));

    if (message) {
      setAddedMessage(message);
    }
  }, [channels.data, form]);

  const refreshChannels = useCallback(() => {
    awaitingAddedChannels.current = true;
    void channels.refetch();
  }, [channels.refetch]);

  const dismissAddedMessage = useCallback(() => {
    setAddedMessage(null);
  }, []);

  const toggleChannel = useCallback(
    (channelId: string) => {
      const next = selectedIds.includes(channelId)
        ? selectedIds.filter((id) => id !== channelId)
        : [...selectedIds, channelId];

      setSelectedIds(next);
      form.setValue("channelId", next[0] ?? "", { shouldValidate: true });
    },
    [form, selectedIds],
  );

  const openSchedule = useCallback(() => {
    form.setValue("mode", "schedule");
    setPickingTime(true);
  }, [form]);

  const cancelSchedule = useCallback(() => {
    setPickingTime(false);

    if (!form.getValues("scheduledAt")) {
      form.setValue("mode", "queue");
    }
  }, [form]);

  const confirmSchedule = useCallback(
    (value: string) => {
      form.setValue("mode", "schedule");
      form.setValue("scheduledAt", value, { shouldValidate: true });
      setPickingTime(false);
    },
    [form],
  );

  const showPublished = useCallback(
    (
      published: {
        channels: {
          channelId: string;
          status: "pending" | "succeeded" | "failed" | "unknown";
          errorMessage: string | null;
        }[];
      },
      mode: "queue" | "schedule",
    ) => {
      const result = bufferPublishResult({
        mode,
        channels: published.channels.map((channel) => {
          const match = channelOptions.find((item) => item.id === channel.channelId);
          return {
            label: match ? bufferChannelLabel(match) : "A channel",
            status: channel.status,
            errorMessage: channel.errorMessage,
          };
        }),
      });

      if (result.kind === "success") {
        setPostedMessage(result.message);
        return;
      }

      setPostError(result.message);
    },
    [channelOptions],
  );

  const publishSelection = useCallback(
    async (
      values: QueueBufferPostInput,
      send: (input: {
        caption: string;
        channelIds: string[];
        imageUrls: string[];
        mode: "queue" | "schedule";
        scheduledAt?: string;
      }) => Promise<{
        channels: {
          channelId: string;
          status: "pending" | "succeeded" | "failed" | "unknown";
          errorMessage: string | null;
        }[];
      }>,
    ) => {
      if (selectedIds.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
        return;
      }

      const scheduled = values.mode === "schedule";
      const chosenTime = values.scheduledAt || scheduledAt;

      try {
        const published = await send({
          caption: values.caption,
          channelIds: selectedIds,
          imageUrls,
          mode: values.mode,
          scheduledAt:
            scheduled && chosenTime ? new Date(chosenTime).toISOString() : undefined,
        });
        showPublished(published, values.mode);
      } catch (error) {
        setPostError(
          error instanceof Error
            ? error.message
            : scheduled
              ? "Buffer could not schedule that post."
              : "Buffer could not queue that post.",
        );
      }
    },
    [form, imageUrls, scheduledAt, selectedIds, showPublished],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    await publishSelection(values, publishPost.mutateAsync);
  });

  const onPostAgain = useCallback(async () => {
    form.clearErrors("root");
    const valid = await form.trigger();

    if (!valid) {
      return;
    }

    await publishSelection(form.getValues(), postAgain.mutateAsync);
  }, [form, postAgain.mutateAsync, publishSelection]);

  if (postedMessage) {
    return <BufferConnectedNotice message={postedMessage} onDone={onClose} />;
  }

  if (postError) {
    return (
      <BufferReturnNotice message={postError} onClose={() => setPostError(null)} />
    );
  }

  return (
    <>
    <BufferPostFrame>
      <BufferPostPreview imageUrls={imageUrls} />
      <form className="flex h-full flex-col gap-5" onSubmit={onSubmit} noValidate>
        {pickingTime ? (
          <BufferPostSchedule
            scheduledAt={scheduledAt}
            onCancel={cancelSchedule}
            onDone={confirmSchedule}
          />
        ) : (
          <>
            <BufferPostClose onClose={onClose} />
            <BufferPostCaption
              disabled={isSubmitting}
              error={form.formState.errors.caption?.message}
              field={form.register("caption")}
            />
              <input type="hidden" {...form.register("channelId")} />
              <input
                type="hidden"
                defaultValue={scheduledAt}
                {...form.register("scheduledAt")}
              />
            <BufferChannelPicker
              channels={channelOptions}
              addedIds={addedIds}
              selectedIds={selectedIds}
              pending={channels.isPending}
              failed={channels.isError}
              disabled={isSubmitting}
              error={form.formState.errors.channelId?.message}
              onToggle={toggleChannel}
              onRefresh={refreshChannels}
            />
            {latestPublish.isPending ? (
              <p className="text-sm text-muted">Loading the last post...</p>
            ) : null}
            {latestPublish.isError ? (
              <p className="text-sm text-red-600">The last post could not be loaded.</p>
            ) : null}
            {savedChannelLines.length > 0 ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">Last post</p>
                <ul className="space-y-1 text-sm text-muted">
                  {savedChannelLines.map((line) => (
                    <li key={line.id}>{line.text}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <BufferPostTiming
              disabled={isSubmitting}
              mode={mode}
              scheduledAt={scheduledAt}
              modeField={form.register("mode")}
              onSchedule={openSchedule}
            />
            <BufferFieldError
              message={
                imageIsPublic
                  ? undefined
                  : "Buffer needs a public image link. This preview only lives on your computer."
              }
            />
            <BufferFieldError
              message={form.formState.errors.scheduledAt?.message}
            />
            <BufferFieldError message={form.formState.errors.root?.message} />
            <div className="mt-auto flex justify-end gap-2">
              {savedPublish ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    !canPostAgain ||
                    isSubmitting ||
                    !imageIsPublic ||
                    channels.isError ||
                    channelOptions.length === 0 ||
                    selectedIds.length === 0
                  }
                  onClick={() => {
                    void onPostAgain();
                  }}
                  className="gap-2"
                >
                  {postAgain.isPending ? (
                    <span
                      aria-hidden="true"
                      className="size-4 shrink-0 animate-spin rounded-full border-2 border-foreground/30 border-t-foreground"
                    />
                  ) : null}
                  Post again
                </Button>
              ) : null}
                <Button
                  type="submit"
                  disabled={
                  isSubmitting ||
                  !imageIsPublic ||
                  channels.isError ||
                  channelOptions.length === 0 ||
                  selectedIds.length === 0
                }
                className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
              >
                {publishPost.isPending || form.formState.isSubmitting ? (
                  <span
                    aria-hidden="true"
                    className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                ) : null}
                {mode === "schedule" ? "Schedule" : "Queue in Buffer"}
              </Button>
            </div>
          </>
        )}
      </form>
    </BufferPostFrame>
    {addedMessage ? (
      <BufferConnectedNotice
        message={addedMessage}
        onDone={dismissAddedMessage}
      />
    ) : null}
    </>
  );
});
