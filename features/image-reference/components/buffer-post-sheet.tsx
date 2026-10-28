"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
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

function formatDueAt(dueAt: string | null) {
  if (!dueAt) {
    return null;
  }

  const date = new Date(dueAt);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function BufferPostSheet({ imageUrl, onClose }: BufferPostSheetProps) {
  const channels = useBufferChannels(true);
  const queuePost = useQueueBufferPost();
  const imageIsPublic = isPublicImageUrl(imageUrl);
  const form = useForm<QueueBufferPostInput>({
    resolver: zodResolver(queueBufferPostInputSchema),
    defaultValues: {
      caption: "",
      channelId: "",
      imageUrl,
      mode: "queue",
      scheduledAt: "",
    },
  });
  const mode = form.watch("mode");
  const queued = queuePost.data;
  const dueLabel = queued ? formatDueAt(queued.dueAt) : null;
  const channelOptions = channels.data ?? [];
  const isSubmitting = form.formState.isSubmitting || queuePost.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      await queuePost.mutateAsync({
        ...values,
        imageUrl,
        scheduledAt:
          values.mode === "schedule" && values.scheduledAt
            ? new Date(values.scheduledAt).toISOString()
            : undefined,
      });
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-post-title"
        className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="buffer-post-title" className="text-lg font-semibold">
            Post to Buffer
          </h2>
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>

        {queued ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-medium">Queued in Buffer</p>
            {dueLabel ? (
              <p className="text-sm text-muted">Goes out {dueLabel}.</p>
            ) : null}
          </div>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={onSubmit} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="buffer-caption">Caption</Label>
              <Textarea
                id="buffer-caption"
                rows={4}
                disabled={isSubmitting}
                {...form.register("caption")}
              />
              {form.formState.errors.caption?.message ? (
                <p className="text-sm text-red-600">
                  {form.formState.errors.caption.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buffer-channel">Channel</Label>
              <NativeSelect
                id="buffer-channel"
                disabled={isSubmitting || channels.isPending}
                {...form.register("channelId")}
              >
                <option value="">
                  {channels.isPending ? "Loading channels..." : "Choose a channel"}
                </option>
                {channelOptions.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {channel.name} · {channel.service} · {channel.organizationName}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.channelId?.message ? (
                <p className="text-sm text-red-600">
                  {form.formState.errors.channelId.message}
                </p>
              ) : null}
              {channels.isError ? (
                <p className="text-sm text-red-600">
                  Buffer channels could not be loaded.
                </p>
              ) : null}
              {!channels.isPending &&
              !channels.isError &&
              channelOptions.length === 0 ? (
                <p className="text-sm text-muted">
                  Connect a social channel in Buffer first.
                </p>
              ) : null}
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">When</legend>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" value="queue" {...form.register("mode")} />
                Queue
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" value="schedule" {...form.register("mode")} />
                Schedule
              </label>
            </fieldset>

            {mode === "schedule" ? (
              <div className="space-y-1.5">
                <Label htmlFor="buffer-time">Time</Label>
                <input
                  id="buffer-time"
                  type="datetime-local"
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                  {...form.register("scheduledAt")}
                />
                {form.formState.errors.scheduledAt?.message ? (
                  <p className="text-sm text-red-600">
                    {form.formState.errors.scheduledAt.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {!imageIsPublic ? (
              <p className="text-sm text-red-600">
                Buffer needs a public image link. This preview only lives on
                your computer.
              </p>
            ) : null}
            {form.formState.errors.root?.message ? (
              <p className="text-sm text-red-600">
                {form.formState.errors.root.message}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !imageIsPublic ||
                channels.isError ||
                channelOptions.length === 0
              }
              className="bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
            >
              {mode === "schedule" ? "Schedule" : "Queue in Buffer"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
