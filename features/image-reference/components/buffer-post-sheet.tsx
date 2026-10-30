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
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useQueueBufferPost } from "@/hooks/buffer/use-queue-buffer-post";
import {
  isPublicImageUrl,
  queueBufferPostInputSchema,
  type QueueBufferPostInput,
} from "@/schemas/buffer/buffer.schema";

type BufferPostSheetProps = {
  imageUrl: string;
  onClose: () => void;
};

export const BufferPostSheet = memo(function BufferPostSheet({
  imageUrl,
  onClose,
}: BufferPostSheetProps) {
  const channels = useBufferChannels(true);
  const queuePost = useQueueBufferPost();
  const imageIsPublic = isPublicImageUrl(imageUrl);
  const attemptIds = useRef(new Map<string, string>());
  const form = useForm<QueueBufferPostInput>({
    resolver: zodResolver(queueBufferPostInputSchema),
    defaultValues: {
      caption: "",
      channelId: "",
      imageUrl,
      mode: "queue",
      scheduledAt: "",
      attemptId: crypto.randomUUID(),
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
  const isSubmitting = form.formState.isSubmitting || queuePost.isPending;

  const seenChannelIds = useRef(new Set<string>());
  const awaitingAddedChannels = useRef(false);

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

  function attemptIdFor(channelId: string) {
    const existing = attemptIds.current.get(channelId);

    if (existing) {
      return existing;
    }

    const created = crypto.randomUUID();
    attemptIds.current.set(channelId, created);
    return created;
  }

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

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    if (selectedIds.length === 0) {
      form.setError("channelId", { message: "Choose a channel." });
      return;
    }

    const scheduled = values.mode === "schedule";

    try {
      for (const channelId of selectedIds) {
        const chosenTime = values.scheduledAt || scheduledAt;

        await queuePost.mutateAsync({
          ...values,
          channelId,
          imageUrl,
          attemptId: attemptIdFor(channelId),
          scheduledAt:
            scheduled && chosenTime
              ? new Date(chosenTime).toISOString()
              : undefined,
        });
      }

      setPostedMessage(
        scheduled
          ? "Scheduled on Buffer Successfully"
          : "Queued on Buffer Successfully",
      );
    } catch (error) {
      setPostError(
        error instanceof Error
          ? error.message
          : scheduled
            ? "Buffer could not schedule that post."
            : "Buffer could not queue that post.",
      );
    }
  });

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
      <BufferPostPreview imageUrl={imageUrl} />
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
            <div className="mt-auto flex justify-end">
                <Button
                  type="submit"
                  disabled={
                  isSubmitting ||
                  !imageIsPublic ||
                  channels.isError ||
                  channelOptions.length === 0 ||
                  selectedIds.length === 0
                }
                className="bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
              >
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
