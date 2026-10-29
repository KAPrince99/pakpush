export type BufferHandoffOutcome =
  | "failed"
  | "connect"
  | "waiting"
  | "need_look"
  | "composer";

export function bufferHandoffOutcome(input: {
  connectionFailed: boolean;
  connected: boolean;
  channelsFailed: boolean;
  channelCount: number;
  hasLook: boolean;
}): BufferHandoffOutcome {
  if (input.connectionFailed || input.channelsFailed) {
    return "failed";
  }

  if (!input.connected) {
    return "connect";
  }

  if (input.channelCount < 1) {
    return "waiting";
  }

  if (!input.hasLook) {
    return "need_look";
  }

  return "composer";
}

export function bufferHandoffIsCurrent(runId: number, latestRunId: number) {
  return runId === latestRunId;
}
