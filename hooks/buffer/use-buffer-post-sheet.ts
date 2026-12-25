"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  captionsByChannelIdFromDrafts,
  cloneBufferChannelDraft,
  createBufferChannelDraft,
  draftsByChannelIdFromPrepare,
  sharedViewFromPrepareChannels,
  snapshotPrepareContentChannels,
  type BufferChannelDraft,
  type BufferChannelPostFormat,
} from "@/features/buffer/lib/buffer-channel-draft";
import {
  bufferChannelAddedMessage,
  bufferChannelLabel,
} from "@/features/buffer/lib/buffer-channel-label";
import { resolveChannelPreviewModels } from "@/features/buffer/lib/buffer-channel-preview";
import { buildPreparedContentPosts } from "@/features/buffer/lib/prepared-content";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { patchAgentCaptionSheetDraft } from "@/hooks/apps/agent-chat-request";
import { useLatestBufferPublish } from "@/hooks/buffer/use-latest-buffer-publish";
import {
  useDeletePrepareContentDraft,
  usePrepareContentDrafts,
  useSavePrepareContentDraft,
} from "@/hooks/buffer/use-prepare-content-drafts";
import { usePublishPreparedBufferPosts } from "@/hooks/buffer/use-publish-buffer-post";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { canPostBufferChannelsAgain } from "@/lib/buffer/publish-save";
import {
  bufferPublishChannelLine,
  bufferPublishResult,
  type BufferPublishResultChannel,
} from "@/lib/buffer/publish-result";
import { AppError, toSafeError } from "@/lib/errors";
import { BUFFER_POST_IMAGE_LIMIT } from "@/lib/buffer/image-assets";
import {
  isBufferScheduleInPast,
  isPublicImageUrl,
  queueBufferPostInputSchema,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";
import {
  canSavePrepareContentDraft,
  type PrepareContentDraft,
} from "@/schemas/buffer/prepare-content-draft.schema";

export type BufferPostCaptionSheetLink = {
  conversationId: string;
  toolId: string;
};

export function useBufferPostSheet(
  initialImageUrls: string[],
  initialDraft: PrepareContentDraft | null = null,
  initialCaption = "",
  captionSheet: BufferPostCaptionSheetLink | null = null,
) {
  const queryClient = useQueryClient();
  const [imageUrls, setImageUrls] = useState(initialImageUrls);
  const [format, setFormatState] = useState<BufferChannelPostFormat>("post");
  const [music, setMusicState] = useState(false);
  const [firstComment, setFirstCommentState] = useState("");
  const [collaborators, setCollaboratorsState] = useState("");
  const channels = useBufferChannels(true);
  const latestPublish = useLatestBufferPublish(imageUrls);
  const publishPrepared = usePublishPreparedBufferPosts();
  const saveDraftMutation = useSavePrepareContentDraft();
  const deleteDraftMutation = useDeletePrepareContentDraft();
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [viewingDrafts, setViewingDrafts] = useState(false);
  const [viewingPreview, setViewingPreview] = useState(false);
  const [draftSavedMessage, setDraftSavedMessage] = useState<string | null>(null);
  const [deletingDraftId, setDeletingDraftId] = useState<string | null>(null);
  // Prefetch while the sheet is open so Drafts rarely starts from an empty flash.
  const draftsQuery = usePrepareContentDrafts(true);
  const hasImages = imageUrls.length > 0;
  const imageIsPublic = hasImages && imageUrls.every(isPublicImageUrl);
  const form = useForm<QueueBufferPostInput>({
    resolver: zodResolver(queueBufferPostInputSchema),
    defaultValues: {
      caption: initialDraft ? "" : initialCaption.trim(),
      channelId: "",
      imageUrls: initialImageUrls,
      mode: "now",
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
  const [publishOutcomes, setPublishOutcomes] = useState<
    BufferPublishResultChannel[] | null
  >(null);
  const [publishOutcomeMode, setPublishOutcomeMode] = useState<"now" | "schedule">(
    "now",
  );
  const [retryingChannelId, setRetryingChannelId] = useState<string | null>(null);
  const [postedMessage, setPostedMessage] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [pickingTime, setPickingTime] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [pendingImageUrls, setPendingImageUrls] = useState<string[] | null>(null);
  const [captionBaseline, setCaptionBaseline] = useState("");
  const [captionGenerating, setCaptionGenerating] = useState(false);
  const [captionGenerateError, setCaptionGenerateError] = useState<string | null>(
    null,
  );
  const [editSeparately, setEditSeparately] = useState(false);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [draftsByChannelId, setDraftsByChannelId] = useState<
    Record<string, BufferChannelDraft>
  >({});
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
  const captionOpenUnedited = useRef(true);
  const captionSheetRef = useRef(captionSheet);
  captionSheetRef.current = captionSheet;
  const selectedIdsRef = useRef(selectedIds);
  const addedIdsRef = useRef(addedIds);
  const editSeparatelyRef = useRef(editSeparately);
  const activeChannelIdRef = useRef(activeChannelId);
  const draftsRef = useRef(draftsByChannelId);
  const imageUrlsRef = useRef(imageUrls);
  const formatRef = useRef(format);
  const musicRef = useRef(music);
  const firstCommentRef = useRef(firstComment);
  const collaboratorsRef = useRef(collaborators);
  const activeDraftIdRef = useRef(activeDraftId);
  const sharedDraftRef = useRef<BufferChannelDraft | null>(null);
  const captionGenerateInFlightRef = useRef(false);
  const captionGenerateAbortRef = useRef<AbortController | null>(null);
  const [channelsTouched, setChannelsTouched] = useState(false);
  selectedIdsRef.current = selectedIds;
  addedIdsRef.current = addedIds;
  editSeparatelyRef.current = editSeparately;
  activeChannelIdRef.current = activeChannelId;
  draftsRef.current = draftsByChannelId;
  imageUrlsRef.current = imageUrls;
  formatRef.current = format;
  musicRef.current = music;
  firstCommentRef.current = firstComment;
  collaboratorsRef.current = collaborators;
  activeDraftIdRef.current = activeDraftId;

  const markDirty = useCallback(() => {
    captionOpenUnedited.current = false;
    hasUserDraft.current = true;
    setIsDirty(true);
  }, []);
  const savedPublish = latestPublish.data ?? null;
  const canPostAgain = savedPublish
    ? canPostBufferChannelsAgain(savedPublish.channels)
    : false;
  const isSubmitting =
    form.formState.isSubmitting ||
    publishPrepared.isPending ||
    retryingChannelId != null;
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
        ? "Post again"
        : "Post now";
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

  const captionsByChannelId = useMemo(
    () => captionsByChannelIdFromDrafts(draftsByChannelId),
    [draftsByChannelId],
  );

  const canPreview = selectedIds.length > 0;

  const previewItems = useMemo(() => {
    if (!viewingPreview) {
      return [];
    }

    return resolveChannelPreviewModels({
      channels: channelOptions,
      selectedChannelIds: selectedIds,
      draftsByChannelId,
      sharedView: createBufferChannelDraft({
        imageUrls,
        caption,
        format,
        music,
        firstComment,
        collaborators,
        mode,
        scheduledAt,
      }),
      editSeparately,
    });
  }, [
    caption,
    channelOptions,
    collaborators,
    draftsByChannelId,
    editSeparately,
    firstComment,
    format,
    imageUrls,
    mode,
    music,
    scheduledAt,
    selectedIds,
    viewingPreview,
  ]);

  const snapshotViewDraft = useCallback((): BufferChannelDraft => {
    return createBufferChannelDraft({
      imageUrls: imageUrlsRef.current,
      caption: form.getValues("caption") ?? "",
      format: formatRef.current,
      music: musicRef.current,
      firstComment: firstCommentRef.current,
      collaborators: collaboratorsRef.current,
      mode: form.getValues("mode"),
      scheduledAt: form.getValues("scheduledAt") ?? "",
    });
  }, [form]);

  const applyDraftToView = useCallback(
    (draft: BufferChannelDraft) => {
      setImageUrls(draft.imageUrls);
      form.setValue("imageUrls", draft.imageUrls, { shouldValidate: true });
      form.setValue("caption", draft.caption, {
        shouldDirty: true,
        shouldValidate: true,
      });
      form.setValue("mode", draft.mode);
      form.setValue("scheduledAt", draft.scheduledAt, { shouldValidate: true });
      setFormatState(draft.format);
      setMusicState(draft.music);
      setFirstCommentState(draft.firstComment);
      setCollaboratorsState(draft.collaborators);
    },
    [form],
  );

  const writeDraftsForTargets = useCallback(
    (targetIds: string[], draft: BufferChannelDraft) => {
      setDraftsByChannelId((current) => {
        const next = { ...current };
        for (const id of targetIds) {
          next[id] = cloneBufferChannelDraft(draft);
        }
        return next;
      });
    },
    [],
  );

  const persistViewToDrafts = useCallback(
    (targetIds: string[]) => {
      if (targetIds.length === 0) {
        return;
      }

      writeDraftsForTargets(targetIds, snapshotViewDraft());
    },
    [snapshotViewDraft, writeDraftsForTargets],
  );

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

  const patchActiveChannelDraft = useCallback(
    (patch: Partial<BufferChannelDraft>) => {
      if (!editSeparatelyRef.current || !activeChannelIdRef.current) {
        return;
      }

      const channelId = activeChannelIdRef.current;
      setDraftsByChannelId((current) => {
        const existing = current[channelId] ?? snapshotViewDraft();
        return {
          ...current,
          [channelId]: { ...existing, ...patch },
        };
      });
    },
    [snapshotViewDraft],
  );

  const setCaption = useCallback(
    (value: string) => {
      markDirty();
      setCaptionGenerateError(null);
      form.setValue("caption", value, { shouldDirty: true, shouldValidate: true });
      patchActiveChannelDraft({ caption: value });
    },
    [form, markDirty, patchActiveChannelDraft],
  );

  const canGenerateCaption =
    imageUrls.length > 0 && imageUrls.every(isPublicImageUrl);

  useEffect(() => {
    return () => {
      captionGenerateAbortRef.current?.abort();
    };
  }, []);

  const generateCaption = useCallback(async () => {
    if (captionGenerateInFlightRef.current) {
      return;
    }

    if (!canGenerateCaption) {
      setCaptionGenerateError("Add at least one public product image first.");
      return;
    }

    captionGenerateAbortRef.current?.abort();
    const abortController = new AbortController();
    captionGenerateAbortRef.current = abortController;

    captionGenerateInFlightRef.current = true;
    setCaptionGenerating(true);
    setCaptionGenerateError(null);

    const activeChannel = editSeparately
      ? channelOptions.find((channel) => channel.id === activeChannelId)
      : undefined;
    const currentCaption = (form.getValues("caption") ?? "").trim();
    const regenerating = currentCaption.length > 0;

    const idempotencyKey = crypto.randomUUID();

    try {
      const response = await fetch("/api/captions/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        signal: abortController.signal,
        body: JSON.stringify({
          imageUrls: imageUrlsRef.current,
          platform: activeChannel?.service,
          existingCaption: regenerating ? currentCaption : undefined,
          instructions: regenerating
            ? "Write a fresh variation that is clearly different from the existing caption."
            : undefined,
        }),
      });

      const payload = (await response.json()) as {
        data?: { caption?: string };
        error?: { message?: string; code?: string };
      };

      if (!response.ok || !payload.data?.caption) {
        throw new AppError(
          payload.error?.message ?? "Unable to generate a caption. Try again.",
          payload.error?.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "VALIDATION",
          response.status,
        );
      }

      const nextCaption = payload.data.caption;
      markDirty();
      form.setValue("caption", nextCaption, {
        shouldDirty: true,
        shouldValidate: true,
      });
      patchActiveChannelDraft({ caption: nextCaption });
      setCaptionBaseline(nextCaption);
    } catch (error) {
      if (abortController.signal.aborted) {
        return;
      }
      setCaptionGenerateError(toSafeError(error).message);
    } finally {
      if (captionGenerateAbortRef.current === abortController) {
        captionGenerateAbortRef.current = null;
      }
      // Server may have reserved/settled even if the client aborted — refresh Usage.
      invalidateUsageSummary(queryClient);
      if (!abortController.signal.aborted) {
        captionGenerateInFlightRef.current = false;
        setCaptionGenerating(false);
      }
    }
  }, [
    activeChannelId,
    canGenerateCaption,
    channelOptions,
    editSeparately,
    form,
    markDirty,
    patchActiveChannelDraft,
    queryClient,
  ]);

  const setFormat = useCallback(
    (value: BufferChannelPostFormat) => {
      markDirty();
      setFormatState(value);
      patchActiveChannelDraft({ format: value });
    },
    [markDirty, patchActiveChannelDraft],
  );

  const setMusic = useCallback(
    (value: boolean) => {
      markDirty();
      setMusicState(value);
      patchActiveChannelDraft({ music: value });
    },
    [markDirty, patchActiveChannelDraft],
  );

  const setFirstComment = useCallback(
    (value: string) => {
      markDirty();
      setFirstCommentState(value);
      patchActiveChannelDraft({ firstComment: value });
    },
    [markDirty, patchActiveChannelDraft],
  );

  const setCollaborators = useCallback(
    (value: string) => {
      markDirty();
      setCollaboratorsState(value);
      patchActiveChannelDraft({ collaborators: value });
    },
    [markDirty, patchActiveChannelDraft],
  );

  const setPostMode = useCallback(
    (value: "now" | "schedule") => {
      markDirty();
      form.setValue("mode", value);
      patchActiveChannelDraft({ mode: value });
    },
    [form, markDirty, patchActiveChannelDraft],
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

  const refreshChannelsQuery = channels.refresh;
  const refreshChannels = useCallback(() => {
    awaitingAddedChannels.current = true;
    void refreshChannelsQuery().catch(() => {
      // Picker already surfaces channels.isError.
    });
  }, [refreshChannelsQuery]);

  const dismissAddedMessage = useCallback(() => {
    setAddedMessage(null);
  }, []);

  const dismissPostError = useCallback(() => {
    setPostError(null);
  }, []);

  const dismissPublishOutcomes = useCallback(() => {
    setPublishOutcomes(null);
    setRetryingChannelId(null);
  }, []);

  const syncImages = useCallback(
    (next: string[]) => {
      setImageUrls(next);
      form.setValue("imageUrls", next, { shouldValidate: true });
      patchActiveChannelDraft({ imageUrls: next });
    },
    [form, patchActiveChannelDraft],
  );

  const removeImageAt = useCallback(
    (index: number) => {
      markDirty();
      const next = imageUrlsRef.current.filter((_, itemIndex) => itemIndex !== index);
      syncImages(next);
    },
    [markDirty, syncImages],
  );

  const openAddImagePicker = useCallback(() => {
    if (!canAddImage) {
      return;
    }

    setViewingPreview(false);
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

      markDirty();
      const current = imageUrlsRef.current;
      const room = BUFFER_POST_IMAGE_LIMIT - current.length;
      const next = room > 0 ? [...current, ...urls.slice(0, room)] : current;
      syncImages(next);
      setPendingImageUrls(null);
      setPickingImage(false);
    },
    [markDirty, syncImages],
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

  const loadChannelDraft = useCallback(
    (channelId: string) => {
      const draft =
        draftsRef.current[channelId] ??
        createBufferChannelDraft(snapshotViewDraft());
      if (!draftsRef.current[channelId]) {
        setDraftsByChannelId((current) => ({
          ...current,
          [channelId]: cloneBufferChannelDraft(draft),
        }));
      }
      applyDraftToView(draft);
      form.setValue("channelId", channelId, { shouldValidate: true });
      setActiveChannelId(channelId);
    },
    [applyDraftToView, form, snapshotViewDraft],
  );

  // Selection is by Buffer channel id (two Instagram accounts stay separate).
  // Add: seed a draft from the current view only if that id has none yet.
  // Remove: drop from selectedIds only — keep draftsByChannelId for the session
  // so re-adding restores the prior caption. In customise mode, clicking a
  // selected non-active channel switches the tab; clicking the active channel
  // deselects after flushing its view into its draft.
  const toggleChannel = useCallback(
    (channelId: string) => {
      setChannelsTouched(true);
      markDirty();

      if (editSeparately && selectedIds.includes(channelId)) {
        if (activeChannelId === channelId) {
          const next = selectedIds.filter((id) => id !== channelId);
          persistViewToDrafts([channelId]);
          setSelectedIds(next);
          if (next.length === 0) {
            setActiveChannelId(null);
            form.setValue("channelId", "", { shouldValidate: true });
            form.setError("channelId", { message: "Choose a channel." });
            return;
          }
          form.clearErrors("channelId");
          loadChannelDraft(next[0]!);
          return;
        }

        if (activeChannelId) {
          persistViewToDrafts([activeChannelId]);
        }
        loadChannelDraft(channelId);
        return;
      }

      const next = selectedIds.includes(channelId)
        ? selectedIds.filter((id) => id !== channelId)
        : [...selectedIds, channelId];

      setSelectedIds(next);
      form.setValue("channelId", next[0] ?? "", { shouldValidate: true });

      if (next.includes(channelId)) {
        setDraftsByChannelId((current) =>
          current[channelId]
            ? current
            : {
                ...current,
                [channelId]: createBufferChannelDraft(snapshotViewDraft()),
              },
        );
        if (editSeparately) {
          if (activeChannelId) {
            persistViewToDrafts([activeChannelId]);
          }
          loadChannelDraft(channelId);
        }
      } else if (editSeparately && activeChannelId === channelId) {
        if (next[0]) {
          loadChannelDraft(next[0]);
        } else {
          setActiveChannelId(null);
        }
      }

      if (next.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
      } else {
        form.clearErrors("channelId");
      }
    },
    [
      activeChannelId,
      editSeparately,
      form,
      loadChannelDraft,
      markDirty,
      persistViewToDrafts,
      selectedIds,
      snapshotViewDraft,
    ],
  );

  const toggleEditSeparately = useCallback(() => {
    markDirty();
    if (editSeparately) {
      // Save the active channel, then restore the shared post from before customise.
      if (activeChannelId) {
        persistViewToDrafts([activeChannelId]);
      }
      const shared =
        sharedDraftRef.current ?? createBufferChannelDraft(snapshotViewDraft());
      applyDraftToView(shared);
      setActiveChannelId(null);
      setEditSeparately(false);
      return;
    }

    // V1 seed: copy the existing shared caption (and draft) into every
    // selected channel that does not already have its own draft.
    const ids = selectedIdsRef.current;
    const shared = snapshotViewDraft();
    sharedDraftRef.current = cloneBufferChannelDraft(shared);
    const seeded: Record<string, BufferChannelDraft> = {
      ...draftsRef.current,
    };
    for (const id of ids) {
      if (!seeded[id]) {
        seeded[id] = cloneBufferChannelDraft(shared);
      }
    }
    setDraftsByChannelId(seeded);
    const firstId = ids[0] ?? null;
    setActiveChannelId(firstId);
    if (firstId) {
      applyDraftToView(seeded[firstId]!);
      form.setValue("channelId", firstId, { shouldValidate: true });
    }
    setEditSeparately(true);
  }, [
    activeChannelId,
    applyDraftToView,
    editSeparately,
    form,
    markDirty,
    persistViewToDrafts,
    snapshotViewDraft,
  ]);

  const openSchedule = useCallback(() => {
    markDirty();
    setPostMode("schedule");
    setViewingPreview(false);
    setPickingImage(false);
    setPickingTime(true);
  }, [markDirty, setPostMode]);

  const cancelSchedule = useCallback(() => {
    setPickingTime(false);

    if (!form.getValues("scheduledAt")) {
      setPostMode("now");
    }
  }, [form, setPostMode]);

  const confirmSchedule = useCallback(
    (value: string) => {
      markDirty();
      form.setValue("mode", "schedule");
      form.setValue("scheduledAt", value, { shouldValidate: true });
      patchActiveChannelDraft({ mode: "schedule", scheduledAt: value });
      setPickingTime(false);
    },
    [form, markDirty, patchActiveChannelDraft],
  );

  const buildSaveDraftInput = useCallback(() => {
    const view = snapshotViewDraft();
    const drafts: Record<string, BufferChannelDraft> = {
      ...draftsRef.current,
    };

    if (editSeparatelyRef.current && activeChannelIdRef.current) {
      drafts[activeChannelIdRef.current] = cloneBufferChannelDraft(view);
    }

    const channels = snapshotPrepareContentChannels(
      drafts,
      selectedIdsRef.current,
      view,
      editSeparatelyRef.current,
    );

    return {
      id: activeDraftIdRef.current ?? undefined,
      selectedChannelIds: [...selectedIdsRef.current],
      editSeparately: editSeparatelyRef.current,
      channels,
      productId: null as string | null,
    };
  }, [snapshotViewDraft]);

  const canSaveDraft = useMemo(() => {
    const view = createBufferChannelDraft({
      imageUrls,
      caption,
      format,
      music,
      firstComment,
      collaborators,
      mode,
      scheduledAt,
    });
    const drafts =
      editSeparately && activeChannelId
        ? {
            ...draftsByChannelId,
            [activeChannelId]: view,
          }
        : draftsByChannelId;
    const channels = snapshotPrepareContentChannels(
      drafts,
      selectedIds,
      view,
      editSeparately,
    );
    return canSavePrepareContentDraft({
      selectedChannelIds: selectedIds,
      channels,
    });
  }, [
    activeChannelId,
    caption,
    collaborators,
    draftsByChannelId,
    editSeparately,
    firstComment,
    format,
    imageUrls,
    mode,
    music,
    scheduledAt,
    selectedIds,
  ]);

  const rememberPostedCaptionSheet = useCallback(async () => {
    const link = captionSheetRef.current;
    if (!link) {
      return;
    }

    try {
      await patchAgentCaptionSheetDraft(link.conversationId, link.toolId, null);
    } catch {
      // The post already succeeded. A leftover draft id falls back on reopen.
    }
  }, []);

  const saveDraft = useCallback(async () => {
    const input = buildSaveDraftInput();
    if (!canSavePrepareContentDraft(input)) {
      form.setError("root", {
        message: "Add an image or a caption before saving a draft.",
      });
      return false;
    }

    form.clearErrors("root");
    try {
      const saved = await saveDraftMutation.mutateAsync(input);
      setActiveDraftId(saved.id);
      setDraftsByChannelId(draftsByChannelIdFromPrepare(saved.channels));
      if (captionSheetRef.current) {
        await patchAgentCaptionSheetDraft(
          captionSheetRef.current.conversationId,
          captionSheetRef.current.toolId,
          saved.id,
        );
      }
      setIsDirty(false);
      setConfirmingClose(false);
      setDraftSavedMessage("Draft saved.");
      captionOpenUnedited.current = true;
      return true;
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof AppError
            ? toSafeError(error).message
            : "Unable to save that draft.",
      });
      return false;
    }
  }, [buildSaveDraftInput, form, saveDraftMutation]);

  const hydrateFromDraft = useCallback(
    (draft: PrepareContentDraft) => {
      const nextDrafts = draftsByChannelIdFromPrepare(draft.channels);
      const view = sharedViewFromPrepareChannels(
        draft.channels,
        draft.selectedChannelIds,
      );
      setDraftsByChannelId(nextDrafts);
      setSelectedIds(draft.selectedChannelIds);
      setAddedIds((current) => {
        const merged = [...current];
        for (const id of draft.selectedChannelIds) {
          if (!merged.includes(id)) {
            merged.push(id);
          }
        }
        return merged;
      });
      setEditSeparately(draft.editSeparately);
      setActiveDraftId(draft.id);
      hasUserDraft.current = true;
      captionOpenUnedited.current = true;
      setIsDirty(false);
      setViewingDrafts(false);
      setViewingPreview(false);
      setPickingImage(false);
      setPickingTime(false);
      setCaptionBaseline(view.caption);

      if (draft.editSeparately && draft.selectedChannelIds[0]) {
        const firstId = draft.selectedChannelIds[0];
        const first = nextDrafts[firstId] ?? view;
        applyDraftToView(first);
        setActiveChannelId(firstId);
        form.setValue("channelId", firstId, { shouldValidate: true });
      } else {
        applyDraftToView(view);
        setActiveChannelId(null);
        sharedDraftRef.current = cloneBufferChannelDraft(view);
        form.setValue("channelId", draft.selectedChannelIds[0] ?? "", {
          shouldValidate: true,
        });
      }
    },
    [applyDraftToView, form],
  );

  const initialDraftRef = useRef(initialDraft);
  initialDraftRef.current = initialDraft;
  const initialCaptionRef = useRef(initialCaption);
  initialCaptionRef.current = initialCaption;

  useLayoutEffect(() => {
    const draft = initialDraftRef.current;
    if (draft) {
      hydrateFromDraft(draft);
      return;
    }

    const caption = initialCaptionRef.current.trim();
    if (!caption) {
      return;
    }

    form.setValue("caption", caption);
    setCaptionBaseline("");
    hasUserDraft.current = true;
    captionOpenUnedited.current = true;
    setIsDirty(true);
    // Mount-only: BufferPostSheet remounts when opening a different draft or caption.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const caption = initialCaptionRef.current.trim();
    if (!caption || initialDraftRef.current) {
      return;
    }

    if (latestPublish.isPending || !captionOpenUnedited.current) {
      return;
    }

    if (savedPublish) {
      setIsDirty(false);
    }
  }, [latestPublish.isPending, savedPublish]);

  const openDrafts = useCallback(() => {
    setPickingImage(false);
    setPickingTime(false);
    setViewingPreview(false);
    setViewingDrafts(true);
  }, []);

  const closeDrafts = useCallback(() => {
    setViewingDrafts(false);
  }, []);

  const openPreview = useCallback(() => {
    if (selectedIdsRef.current.length === 0) {
      setChannelsTouched(true);
      return;
    }

    if (editSeparatelyRef.current && activeChannelIdRef.current) {
      writeDraftsForTargets(
        [activeChannelIdRef.current],
        snapshotViewDraft(),
      );
    }

    setPickingImage(false);
    setPickingTime(false);
    setViewingDrafts(false);
    setViewingPreview(true);
  }, [snapshotViewDraft, writeDraftsForTargets]);

  const closePreview = useCallback(() => {
    setViewingPreview(false);
  }, []);

  const deleteDraftFromList = useCallback(
    async (draftId: string) => {
      setDeletingDraftId(draftId);
      try {
        await deleteDraftMutation.mutateAsync(draftId);
        if (activeDraftIdRef.current === draftId) {
          setActiveDraftId(null);
        }
      } catch (error) {
        form.setError("root", {
          message:
            error instanceof AppError
              ? toSafeError(error).message
              : "Unable to delete that draft.",
        });
      } finally {
        setDeletingDraftId(null);
      }
    },
    [deleteDraftMutation, form],
  );

  const requestClose = useCallback(() => {
    if (viewingPreview) {
      setViewingPreview(false);
      return "stay" as const;
    }

    if (viewingDrafts) {
      setViewingDrafts(false);
      return "stay" as const;
    }

    if (!isDirty) {
      return "close" as const;
    }

    setConfirmingClose(true);
    return "confirm" as const;
  }, [isDirty, viewingDrafts, viewingPreview]);

  const cancelDirtyClose = useCallback(() => {
    setConfirmingClose(false);
  }, []);

  const pendingCloseAfterDraftSaveRef = useRef<(() => void) | null>(null);

  const dismissDraftSavedMessage = useCallback(() => {
    setDraftSavedMessage(null);
    const close = pendingCloseAfterDraftSaveRef.current;
    pendingCloseAfterDraftSaveRef.current = null;
    close?.();
  }, []);

  const saveDraftAndClose = useCallback(
    async (onClose: () => void) => {
      pendingCloseAfterDraftSaveRef.current = onClose;
      const saved = await saveDraft();
      if (!saved) {
        pendingCloseAfterDraftSaveRef.current = null;
      }
      // Keep sheet open so the "Draft saved." modal can show; dismiss closes.
    },
    [saveDraft],
  );

  const publish = publishPrepared.mutateAsync;
  const publishSelection = useCallback(
    async (values: QueueBufferPostInput) => {
      if (selectedIds.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
        return;
      }

      const view = snapshotViewDraft();
      const drafts: Record<string, BufferChannelDraft> = {
        ...draftsRef.current,
      };
      const customise = editSeparatelyRef.current;

      if (customise && activeChannelId) {
        drafts[activeChannelId] = cloneBufferChannelDraft(view);
      } else {
        const shared = createBufferChannelDraft({
          ...view,
          caption: values.caption,
          mode: values.mode,
          scheduledAt: values.scheduledAt || scheduledAt || view.scheduledAt,
          imageUrls:
            values.imageUrls.length > 0 ? values.imageUrls : imageUrls,
        });
        for (const id of selectedIds) {
          drafts[id] = cloneBufferChannelDraft(shared);
        }
      }

      for (const id of selectedIds) {
        if (!drafts[id]) {
          drafts[id] = cloneBufferChannelDraft(view);
        }
      }

      setDraftsByChannelId(drafts);

      const sharedView = customise
        ? view
        : (drafts[selectedIds[0]] ?? view);
      const posts = buildPreparedContentPosts({
        selectedChannelIds: selectedIds,
        draftsByChannelId: drafts,
        sharedView,
        editSeparately: customise,
      });

      const localFailures: {
        channelId: string;
        status: "failed";
        errorMessage: string;
      }[] = [];

      for (const post of posts) {
        if (
          post.imageUrls.length === 0 ||
          !post.imageUrls.every(isPublicImageUrl)
        ) {
          localFailures.push({
            channelId: post.channelId,
            status: "failed",
            errorMessage: customise
              ? "Each customised channel needs a public image before publishing."
              : "Add a public image before publishing.",
          });
        }
      }

      const validPosts = posts.filter(
        (post) =>
          !localFailures.some((failure) => failure.channelId === post.channelId),
      );

      let publishedChannels: {
        channelId: string;
        status: "succeeded" | "failed" | "unknown" | "pending";
        errorMessage: string | null;
      }[] = [...localFailures];
      let resultMode: "now" | "schedule" = values.mode;

      if (validPosts.some((post) => post.mode === "schedule")) {
        resultMode = "schedule";
      }

      if (validPosts.length > 0) {
        try {
          const published = await publish({ posts: validPosts });
          publishedChannels = [...publishedChannels, ...published.channels];
          resultMode = published.mode;
        } catch (error) {
          for (const post of validPosts) {
            publishedChannels.push({
              channelId: post.channelId,
              status: "failed",
              errorMessage:
                error instanceof AppError
                  ? toSafeError(error).message
                  : post.mode === "schedule"
                    ? "Buffer could not schedule that post."
                    : "Buffer could not post that.",
            });
          }
        }
      }

      if (publishedChannels.length === 0) {
        form.setError("channelId", { message: "Choose a channel." });
        return;
      }

      const resultChannels = publishedChannels.map((channel) => {
        const match = channelOptions.find(
          (item) => item.id === channel.channelId,
        );
        return {
          channelId: channel.channelId,
          label: match ? bufferChannelLabel(match) : "A channel",
          status: channel.status,
          errorMessage: channel.errorMessage,
        };
      });

      const result = bufferPublishResult({
        mode: resultMode,
        channels: resultChannels,
      });

      if (result.kind === "success") {
        const draftId = activeDraftIdRef.current;
        if (draftId) {
          try {
            await deleteDraftMutation.mutateAsync(draftId);
            setActiveDraftId(null);
          } catch {
            // Publish already succeeded; draft cleanup can fail quietly.
          }
        }
        await rememberPostedCaptionSheet();
        setIsDirty(false);
        captionOpenUnedited.current = true;
        setPublishOutcomes(null);
        setPostedMessage(result.message);
        return;
      }

      setPublishOutcomeMode(resultMode);
      setPublishOutcomes(result.channels);
      setPostError(null);
    },
    [
      activeChannelId,
      channelOptions,
      deleteDraftMutation,
      form,
      imageUrls,
      publish,
      rememberPostedCaptionSheet,
      scheduledAt,
      selectedIds,
      snapshotViewDraft,
    ],
  );

  const retryFailedChannel = useCallback(
    async (channelId: string) => {
      const customise = editSeparatelyRef.current;
      const view = snapshotViewDraft();
      const drafts = { ...draftsRef.current };

      if (customise && activeChannelIdRef.current) {
        drafts[activeChannelIdRef.current] = cloneBufferChannelDraft(view);
        setDraftsByChannelId(drafts);
      }

      const draft = customise
        ? (drafts[channelId] ?? view)
        : createBufferChannelDraft({
            ...view,
            caption: form.getValues("caption") ?? "",
            mode: form.getValues("mode"),
            scheduledAt: form.getValues("scheduledAt") ?? "",
            imageUrls:
              (form.getValues("imageUrls")?.length ?? 0) > 0
                ? form.getValues("imageUrls")
                : imageUrlsRef.current,
          });

      if (
        draft.imageUrls.length === 0 ||
        !draft.imageUrls.every(isPublicImageUrl)
      ) {
        setPublishOutcomes((current) =>
          (current ?? []).map((channel) =>
            channel.channelId === channelId
              ? {
                  ...channel,
                  status: "failed",
                  errorMessage: "Add a public image before publishing.",
                }
              : channel,
          ),
        );
        return;
      }

      const posts = buildPreparedContentPosts({
        selectedChannelIds: [channelId],
        draftsByChannelId: { [channelId]: draft },
        sharedView: draft,
        editSeparately: false,
      });

      setRetryingChannelId(channelId);

      try {
        const published = await publish({ posts });
        const match = channelOptions.find((item) => item.id === channelId);
        const label = match ? bufferChannelLabel(match) : "A channel";
        const channelResult = published.channels[0];
        const nextOutcome: BufferPublishResultChannel = {
          channelId,
          label,
          status: channelResult?.status ?? "failed",
          errorMessage:
            channelResult?.errorMessage ??
            (channelResult ? null : "Buffer could not post that."),
        };

        const base = publishOutcomes ?? [];
        const merged = base.some((item) => item.channelId === channelId)
          ? base.map((item) =>
              item.channelId === channelId ? nextOutcome : item,
            )
          : [...base, nextOutcome];

        const result = bufferPublishResult({
          mode: published.mode,
          channels: merged,
        });

        setPublishOutcomeMode(published.mode);

        if (result.kind === "success") {
          const draftId = activeDraftIdRef.current;
          if (draftId) {
            try {
              await deleteDraftMutation.mutateAsync(draftId);
              setActiveDraftId(null);
            } catch {
              // Publish already succeeded; draft cleanup can fail quietly.
            }
          }
          await rememberPostedCaptionSheet();
          setIsDirty(false);
          captionOpenUnedited.current = true;
          setPublishOutcomes(null);
          setPostedMessage(result.message);
          return;
        }

        setPublishOutcomes(result.channels);
      } catch (error) {
        const message =
          error instanceof AppError
            ? toSafeError(error).message
            : "Buffer could not post that.";
        setPublishOutcomes((current) =>
          (current ?? []).map((channel) =>
            channel.channelId === channelId
              ? {
                  ...channel,
                  status: "failed",
                  errorMessage: message,
                }
              : channel,
          ),
        );
      } finally {
        setRetryingChannelId(null);
      }
    },
    [
      channelOptions,
      deleteDraftMutation,
      form,
      publish,
      publishOutcomes,
      rememberPostedCaptionSheet,
      snapshotViewDraft,
    ],
  );

  const retryAllFailedChannels = useCallback(async () => {
    const failedIds = (publishOutcomes ?? [])
      .filter(
        (channel) =>
          channel.status === "failed" || channel.status === "unknown",
      )
      .map((channel) => channel.channelId);

    if (failedIds.length === 0) {
      return;
    }

    for (const channelId of failedIds) {
      await retryFailedChannel(channelId);
    }
  }, [publishOutcomes, retryFailedChannel]);

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    setPublishOutcomes(null);
    setPostedMessage(null);
    await publishSelection(values);
  });

  return {
    form,
    onSubmit,
    mode,
    scheduledAt,
    scheduleIsPast,
    setPostMode,
    caption,
    captionEdited,
    captionsByChannelId,
    setCaption,
    canGenerateCaption,
    captionGenerating,
    captionGenerateError,
    generateCaption,
    format,
    setFormat,
    music,
    setMusic,
    firstComment,
    setFirstComment,
    collaborators,
    setCollaborators,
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
    editSeparately,
    activeChannelId,
    toggleEditSeparately,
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
    publishOutcomes,
    publishOutcomeMode,
    retryingChannelId,
    retryFailedChannel,
    retryAllFailedChannels,
    dismissPublishOutcomes,
    postedMessage,
    addedMessage,
    dismissAddedMessage,
    activeDraftId,
    isDirty,
    canSaveDraft,
    draftSaving: saveDraftMutation.isPending,
    saveDraft,
    confirmingClose,
    requestClose,
    cancelDirtyClose,
    saveDraftAndClose,
    viewingDrafts,
    openDrafts,
    closeDrafts,
    viewingPreview,
    canPreview,
    previewItems,
    openPreview,
    closePreview,
    drafts: draftsQuery.data ?? [],
    // Skeleton while first load, or while refetching an empty cache (avoids
    // "No saved drafts yet" flashing before the real list arrives).
    draftsPending:
      viewingDrafts &&
      !draftsQuery.isError &&
      (draftsQuery.isLoading ||
        draftsQuery.data === undefined ||
        (draftsQuery.isFetching && draftsQuery.data.length === 0)),
    draftsFailed: draftsQuery.isError,
    hydrateFromDraft,
    deleteDraftFromList,
    deletingDraftId,
    draftSavedMessage,
    dismissDraftSavedMessage,
  };
}

export type BufferPostSheetState = ReturnType<typeof useBufferPostSheet>;
