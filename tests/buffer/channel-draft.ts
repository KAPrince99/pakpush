import { describe, expect, it } from "vitest";
import {
  captionsByChannelIdFromDrafts,
  createBufferChannelDraft,
} from "@/features/buffer/lib/buffer-channel-draft";

describe("Buffer channel draft captions map", () => {
  it("derives captions keyed by channel id", () => {
    const captions = captionsByChannelIdFromDrafts({
      "channel-ig": createBufferChannelDraft({ caption: "Instagram caption" }),
      "channel-tw": createBufferChannelDraft({ caption: "Twitter caption" }),
    });

    expect(captions).toEqual({
      "channel-ig": "Instagram caption",
      "channel-tw": "Twitter caption",
    });
  });
});
