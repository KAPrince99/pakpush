"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  bufferChannelAddedMessage,
  bufferChannelLabel,
} from "@/features/buffer/lib/buffer-channel-label";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useLatestBufferPublish } from "@/hooks/buffer/use-latest-buffer-publish";
import { usePublishBufferPost } from "@/hooks/buffer/use-publish-buffer-post";
import { canPostBufferChannelsAgain } from "@/lib/buffer/publish-save";
import { bufferPublishChannelLine, bufferPublishResult } from "@/lib/buffer/publish-result";
import { AppError, toSafeError } from "@/lib/errors";
import {
  isBufferScheduleInPast,
  isPublicImageUrl,
  queueBufferPostInputSchema,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";

export function useBufferPostSheet(imageUrls: string[]) {
  const channels = useBufferChannels(true);
  const latestPublish = useLatestBufferPublish(imageUrls);
  const publishPost = usePublishBufferPost();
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
  const scheduledAt = form.watch("scheduledAt") ?? "";
  const scheduleIsPast = isBufferScheduleInPast(mode, scheduledAt);
  const channelOptions = useMemo(() => channels.data ?? [], [channels.data]);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [postError, setPostError] = useState<string | null>(null);
  const [postedMessage, setPostedMessage] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [pickingTime, setPickingTime] = useState(false);
  const seenChannelIds = useRef(new Set<string>());
  const awaitingAddedChannels = useRef(false);
  const appliedPublishId = useRef<string | null>(null);
  const savedPublish = latestPublish.data ?? null;
  const canPostAgain = savedPublish
    ? canPostBufferChannelsAgain(savedPublish.channels)
    : false;
  const isSubmitting = form.formState.isSubmitting || publishPost.isPending;
  const submitLabel =
    mode === "schedule"
      ? canPostAgain
        ? "Schedule again"
        : "Schedule"
      : canPostAgain
        ? "Queue again"
        : "Queue in Buffer";
  const submitDisabled =
    isSubmitting ||
    !imageIsPublic ||
    scheduleIsPast ||
    channels.isError ||
    channelOptions.length === 0 ||
    selectedIds.length === 0;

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

  const refetchChannels = channels.refetch;
  const refreshChannels = useCallback(() => {
    awaitingAddedChannels.current = true;
    void refetchChannels();
  }, [refetchChannels]);

  const dismissAddedMessage = useCallback(() => {
    setAddedMessage(null);
  }, []);

  const dismissPostError = useCallback(() => {
    setPostError(null);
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

  const publish = publishPost.mutateAsync;
  const publishSelection = useCallback(
    async (values: QueueBufferPostInput) => {
      if (selectedIds.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
        return;
      }

      const scheduled = values.mode === "schedule";
      const chosenTime = values.scheduledAt || scheduledAt;

      try {
        const published = await publish({
          caption: values.caption,
          channelIds: selectedIds,
          imageUrls,
          mode: values.mode,
          scheduledAt:
            scheduled && chosenTime ? new Date(chosenTime).toISOString() : undefined,
        });
        const result = bufferPublishResult({
          mode: values.mode,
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
      } catch (error) {
        setPostError(
          error instanceof AppError
            ? toSafeError(error).message
            : scheduled
              ? "Buffer could not schedule that post."
              : "Buffer could not queue that post.",
        );
      }
    },
    [channelOptions, form, imageUrls, publish, scheduledAt, selectedIds],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    await publishSelection(values);
  });

  return {
    form,
    onSubmit,
    mode,
    scheduledAt,
    scheduleIsPast,
    imageIsPublic,
    channelOptions,
    channelsPending: channels.isPending,
    channelsFailed: channels.isError,
    addedIds,
    selectedIds,
    toggleChannel,
    refreshChannels,
    latestPending: latestPublish.isPending,
    latestFailed: latestPublish.isError,
    savedChannelLines,
    isSubmitting,
    submitLabel,
    submitDisabled,
    pickingTime,
    openSchedule,
    cancelSchedule,
    confirmSchedule,
    postError,
    dismissPostError,
    postedMessage,
    addedMessage,
    dismissAddedMessage,
  };
}

export type BufferPostSheetState = ReturnType<typeof useBufferPostSheet>;
