export type BufferStudioStatus =
  | "checking"
  | "not_connected"
  | "connected_no_channels"
  | "ready"
  | "connection_error";

export function bufferStudioStatus(input: {
  connectionPending: boolean;
  connectionFailed: boolean;
  connected: boolean;
  channelsPending: boolean;
  channelsFailed: boolean;
  channelCount: number;
}): BufferStudioStatus {
  if (input.connectionPending) {
    return "checking";
  }

  if (input.connectionFailed) {
    return "connection_error";
  }

  if (!input.connected) {
    return "not_connected";
  }

  if (input.channelsPending) {
    return "checking";
  }

  if (input.channelsFailed) {
    return "connection_error";
  }

  if (input.channelCount > 0) {
    return "ready";
  }

  return "connected_no_channels";
}
