"use client";

import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";

/**
 * Silently warms Buffer connection (and channels when connected) for the signed-in
 * app shell so studios do not flash Post-to-socials while status loads.
 */
export function BufferConnectionWarmup() {
  const connection = useBufferConnection();
  const connected = connection.data?.connected === true;
  useBufferChannels(connected);

  return null;
}
