import {
  IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES,
  type ImageReferenceBufferReturn,
} from "@/features/image-reference/constants";

export function readBufferReturn(): ImageReferenceBufferReturn | null {
  const value = new URLSearchParams(window.location.search).get("buffer");

  if (value && value in IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES) {
    return value as ImageReferenceBufferReturn;
  }

  return null;
}

export function bufferReturnMessage(result: ImageReferenceBufferReturn) {
  return IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES[result];
}

export type ShownBufferReturn = ImageReferenceBufferReturn | "still";

export function resolveBufferReturn(
  visit: ImageReferenceBufferReturn | null,
  status: { pending: boolean; failed: boolean; connected: boolean },
): ShownBufferReturn | null {
  if (!visit) {
    return null;
  }

  if (visit === "connected" || visit === "expired" || visit === "mismatch") {
    return visit;
  }

  if (status.pending || status.failed) {
    return null;
  }

  if (status.connected && visit === "error") {
    return "connected";
  }

  if (status.connected && visit === "denied") {
    return "still";
  }

  return visit;
}

export function forgetBufferReturn() {
  const url = new URL(window.location.href);
  url.searchParams.delete("buffer");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}
