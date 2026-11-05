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
import { BUFFER_POST_IMAGE_LIMIT } from "@/lib/buffer/image-assets";
import {
  isBufferScheduleInPast,
  isPublicImageUrl,
  queueBufferPostInputSchema,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";

export function useBufferPostSheet(initialImageUrls: string[]) {
  const [imageUrls, setImageUrls] = useState(initialImageUrls);
  const channels = useBufferChannels(true);
  const latestPublish = useLatestBufferPublish(imageUrls);
  const publishPost = usePublishBufferPost();
  const hasImages = imageUrls.length > 0;
  const imageIsPublic = hasImages && imageUrls.every(isPublicImageUrl);
  const form = useForm<QueueBufferPostInput>({
    resolver: zodResolver(queueBufferPostInputSchema),
    defaultValues: {
      caption: "",
      channelId: "",
      imageUrls: initialImageUrls,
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
  const [pickingImage, setPickingImage] = useState(false);
  const [pendingImageUrls, setPendingImageUrls] = useState<string[] | null>(null);
  const [captionBaseline, setCaptionBaseline] = useState("");
  const caption = form.watch("caption") ?? "";
  const captionEdited = caption !== captionBaseline;
  const canAddImage = imageUrls.length < BUFFER_POST_IMAGE_LIMIT;
  const remainingImageSlots = Math.max(0, BUFFER_POST_IMAGE_LIMIT - imageUrls.length);
  const duplicateImageUrls = pendingImageUrls
    ? pendingImageUrls.filter((url) => imageUrls.includes(url))
    : [];
  const duplicateImageCount = duplicateImageUrls.length;
  const seenChannelIds = useRef(new Set<string>());
  const awaitingAddedChannels = useRef(false);
  const appliedPublishId = useRef<string | null>(null);
  const hasUserDraft = useRef(false);
  const selectedIdsRef = useRef(selectedIds);
  const addedIdsRef = useRef(addedIds);
  const [channelsTouched, setChannelsTouched] = useState(false);
  selectedIdsRef.current = selectedIds;
  addedIdsRef.current = addedIds;
  const savedPublish = latestPublish.data ?? null;
  const canPostAgain = savedPublish
    ? canPostBufferChannelsAgain(savedPublish.channels)
    : false;
  const isSubmitting = form.formState.isSubmitting || publishPost.isPending;
  const imageError = !hasImages
    ? "Add an image before publishing."
    : !imageIsPublic
      ? "Buffer needs a public image link. This preview only lives on your computer."
      : undefined;
  const channelError =
    channelsTouched &&
    !channels.isPending &&
    !channels.isError &&
    channelOptions.length > 0 &&
    selectedIds.length === 0
      ? "Choose a channel."
      : undefined;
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
    !hasImages ||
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

    if (hasUserDraft.current) {
      return;
    }

    form.reset({
      caption: savedPublish.caption,
      channelId: form.getValues("channelId") || savedPublish.channels[0]?.channelId || "",
      imageUrls,
      mode: savedPublish.mode,
      scheduledAt: savedPublish.scheduledAt ?? "",
    });
    setCaptionBaseline(savedPublish.caption);
  }, [form, imageUrls, savedPublish]);

  const setCaption = useCallback(
    (value: string) => {
      hasUserDraft.current = true;
      form.setValue("caption", value, { shouldDirty: true, shouldValidate: true });
    },
    [form],
  );

  useEffect(() => {
    const options = channels.data;

    if (!options) {
      return;
    }

    const optionIds = new Set(options.map((channel) => channel.id));
    const newcomers = options.filter(
      (channel) => !seenChannelIds.current.has(channel.id),
    );
    const newcomerIds = newcomers.map((channel) => channel.id);

    for (const id of [...seenChannelIds.current]) {
      if (!optionIds.has(id)) {
        seenChannelIds.current.delete(id);
      }
    }

    for (const channel of options) {
      seenChannelIds.current.add(channel.id);
    }

    const currentAdded = addedIdsRef.current;
    const nextAdded = [
      ...currentAdded.filter((id) => optionIds.has(id)),
      ...newcomerIds.filter((id) => !currentAdded.includes(id)),
    ];
    const currentSelected = selectedIdsRef.current;
    const keptSelected = currentSelected.filter((id) => optionIds.has(id));
    const nextSelected = [
      ...keptSelected,
      ...newcomerIds.filter((id) => !keptSelected.includes(id)),
    ];

    if (
      nextAdded.length !== currentAdded.length ||
      nextAdded.some((id, index) => id !== currentAdded[index])
    ) {
      setAddedIds(nextAdded);
    }

    if (
      nextSelected.length !== currentSelected.length ||
      nextSelected.some((id, index) => id !== currentSelected[index])
    ) {
      setSelectedIds(nextSelected);
    }

    if (currentSelected.length > 0 && nextSelected.length === 0 && optionIds.size > 0) {
      setChannelsTouched(true);
    }

    if (newcomers.length === 0 || !awaitingAddedChannels.current) {
      return;
    }

    awaitingAddedChannels.current = false;
    const message = bufferChannelAddedMessage(newcomers.map(bufferChannelLabel));

    if (message) {
      setAddedMessage(message);
    }
  }, [channels.data]);

  useEffect(() => {
    if (selectedIds.length === 0) {
      if (form.getValues("channelId")) {
        form.setValue("channelId", "", { shouldValidate: true });
      }
      return;
    }

    if (!selectedIds.includes(form.getValues("channelId"))) {
      form.setValue("channelId", selectedIds[0] ?? "", { shouldValidate: true });
    }
  }, [form, selectedIds]);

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

  const removeImageAt = useCallback(
    (index: number) => {
      hasUserDraft.current = true;
      setImageUrls((current) => {
        const next = current.filter((_, itemIndex) => itemIndex !== index);
        form.setValue("imageUrls", next, { shouldValidate: true });
        return next;
      });
    },
    [form],
  );

  const openAddImagePicker = useCallback(() => {
    if (!canAddImage) {
      return;
    }

    setPickingTime(false);
    setPickingImage(true);
  }, [canAddImage]);

  const cancelImagePicker = useCallback(() => {
    setPickingImage(false);
  }, []);

  const appendImages = useCallback(
    (urls: string[]) => {
      if (urls.length === 0) {
        setPendingImageUrls(null);
        setPickingImage(false);
        return;
      }

      hasUserDraft.current = true;
      setImageUrls((current) => {
        const room = BUFFER_POST_IMAGE_LIMIT - current.length;
        const next = room > 0 ? [...current, ...urls.slice(0, room)] : current;
        form.setValue("imageUrls", next, { shouldValidate: true });
        return next;
      });
      setPendingImageUrls(null);
      setPickingImage(false);
    },
    [form],
  );

  const addImages = useCallback(
    (urls: string[]) => {
      if (urls.length === 0 || imageUrls.length >= BUFFER_POST_IMAGE_LIMIT) {
        return;
      }

      const room = BUFFER_POST_IMAGE_LIMIT - imageUrls.length;
      const nextUrls = urls.slice(0, room);
      const hasDuplicate = nextUrls.some((url) => imageUrls.includes(url));

      if (hasDuplicate) {
        setPendingImageUrls(nextUrls);
        setPickingImage(false);
        return;
      }

      appendImages(nextUrls);
    },
    [appendImages, imageUrls],
  );

  const confirmDuplicateImage = useCallback(() => {
    if (!pendingImageUrls) {
      return;
    }

    appendImages(pendingImageUrls);
  }, [appendImages, pendingImageUrls]);

  const cancelDuplicateImage = useCallback(() => {
    if (!pendingImageUrls) {
      setPendingImageUrls(null);
      return;
    }

    const uniqueUrls = pendingImageUrls.filter((url) => !imageUrls.includes(url));
    appendImages(uniqueUrls);
  }, [appendImages, imageUrls, pendingImageUrls]);

  const toggleChannel = useCallback(
    (channelId: string) => {
      setChannelsTouched(true);
      const next = selectedIds.includes(channelId)
        ? selectedIds.filter((id) => id !== channelId)
        : [...selectedIds, channelId];

      setSelectedIds(next);
      form.setValue("channelId", next[0] ?? "", { shouldValidate: true });

      if (next.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
      } else {
        form.clearErrors("channelId");
      }
    },
    [form, selectedIds],
  );

  const openSchedule = useCallback(() => {
    hasUserDraft.current = true;
    form.setValue("mode", "schedule");
    setPickingImage(false);
    setPickingTime(true);
  }, [form]);

  const cancelSchedule = useCallback(() => {
    setPickingTime(false);

    if (!form.getValues("scheduledAt")) {
      hasUserDraft.current = true;
      form.setValue("mode", "queue");
    }
  }, [form]);

  const confirmSchedule = useCallback(
    (value: string) => {
      hasUserDraft.current = true;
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
    caption,
    captionEdited,
    setCaption,
    imageUrls,
    imageError,
    removeImageAt,
    addImages,
    canAddImage,
    remainingImageSlots,
    pickingImage,
    openAddImagePicker,
    cancelImagePicker,
    pendingImageUrls,
    duplicateImageUrls,
    duplicateImageCount,
    confirmDuplicateImage,
    cancelDuplicateImage,
    imageIsPublic,
    channelOptions,
    channelError,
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
