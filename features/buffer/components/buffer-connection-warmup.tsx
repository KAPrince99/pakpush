"use client";

import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";

/**
 * Silently warms Buffer connection status for the signed-in app shell so studios
 * do not flash Post-to-socials while status loads. Channels are loaded on demand
 * (post sheet / media posts), not on every page.
 */
export function BufferConnectionWarmup() {
  useBufferConnection();

  return null;
}
