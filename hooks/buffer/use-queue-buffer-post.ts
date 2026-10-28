"use client";

import { useMutation } from "@tanstack/react-query";
import { queueBufferPostAction } from "@/actions/buffer/queue-buffer-post";
import type { QueueBufferPostInput } from "@/schemas/buffer/buffer.schema";

export function useQueueBufferPost() {
  return useMutation({
    mutationFn: async (input: QueueBufferPostInput) => {
      const result = await queueBufferPostAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}
