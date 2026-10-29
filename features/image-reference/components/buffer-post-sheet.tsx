"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { BufferChannelPicker } from "@/features/image-reference/components/buffer-channel-picker";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";
import { BufferPostCaption } from "@/features/image-reference/components/buffer-post-caption";
import { BufferPostClose } from "@/features/image-reference/components/buffer-post-close";
import { BufferPostFrame } from "@/features/image-reference/components/buffer-post-frame";
import { BufferPostPreview } from "@/features/image-reference/components/buffer-post-preview";
import { BufferPostResult } from "@/features/image-reference/components/buffer-post-result";
import { BufferPostTiming } from "@/features/image-reference/components/buffer-post-timing";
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
  const [posted, setPosted] = useState<{
    count: number;
    dueAt: string | null;
  } | null>(null);
  const isSubmitting = form.formState.isSubmitting || queuePost.isPending;

  useEffect(() => {
    const options = channels.data;

    if (!options?.length || addedIds.length > 0) {
      return;
    }

    const ids = options.map((channel) => channel.id);
    setAddedIds(ids);
    setSelectedIds(ids);
    form.setValue("channelId", ids[0] ?? "");
  }, [addedIds.length, channels.data, form]);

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

  const addChannel = useCallback(
    (channelId: string) => {
      const nextAdded = addedIds.includes(channelId)
        ? addedIds
        : [...addedIds, channelId];
      const nextSelected = selectedIds.includes(channelId)
        ? selectedIds
        : [...selectedIds, channelId];

      setAddedIds(nextAdded);
      setSelectedIds(nextSelected);
      form.setValue("channelId", nextSelected[0] ?? "", { shouldValidate: true });
    },
    [addedIds, form, selectedIds],
  );

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    if (selectedIds.length === 0) {
      form.setError("channelId", { message: "Choose a channel." });
      return;
    }

    try {
      let dueAt: string | null = null;

      for (const channelId of selectedIds) {
        const result = await queuePost.mutateAsync({
          ...values,
          channelId,
          imageUrl,
          attemptId: attemptIdFor(channelId),
          scheduledAt:
            values.mode === "schedule" && values.scheduledAt
              ? new Date(values.scheduledAt).toISOString()
              : undefined,
        });
        dueAt = result.dueAt;
      }

      setPosted({ count: selectedIds.length, dueAt });
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Buffer could not queue that post.",
      });
    }
  });

  return (
    <BufferPostFrame>
      <BufferPostPreview imageUrl={imageUrl} />
      {posted ? (
        <div className="flex flex-col">
          <BufferPostClose onClose={onClose} />
          <BufferPostResult count={posted.count} dueAt={posted.dueAt} />
        </div>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
          <BufferPostClose onClose={onClose} />
          <BufferPostCaption
            disabled={isSubmitting}
            error={form.formState.errors.caption?.message}
            field={form.register("caption")}
          />
          <input type="hidden" {...form.register("channelId")} />
          <BufferChannelPicker
            channels={channelOptions}
            addedIds={addedIds}
            selectedIds={selectedIds}
            pending={channels.isPending}
            failed={channels.isError}
            disabled={isSubmitting}
            error={form.formState.errors.channelId?.message}
            onToggle={toggleChannel}
            onAdd={addChannel}
          />
          <BufferPostTiming
            disabled={isSubmitting}
            mode={mode}
            scheduleError={form.formState.errors.scheduledAt?.message}
            modeField={form.register("mode")}
            timeField={form.register("scheduledAt")}
          />
          <BufferFieldError
            message={
              imageIsPublic
                ? undefined
                : "Buffer needs a public image link. This preview only lives on your computer."
            }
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
        </form>
      )}
    </BufferPostFrame>
  );
});
