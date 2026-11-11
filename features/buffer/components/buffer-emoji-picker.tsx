"use client";

import { useEffect, useRef } from "react";
import data from "@emoji-mart/data";
import { Picker } from "emoji-mart";

type EmojiSelection = {
  native?: string;
};

/** Project background grey (#e6e8eb) as emoji-mart RGB tokens. */
const GREY_RGB = "230, 232, 235";

export function BufferEmojiPicker({
  onSelect,
}: {
  onSelect: (emoji: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    const picker = new Picker({
      data,
      theme: "light",
      previewPosition: "none",
      skinTonePosition: "search",
      onEmojiSelect: (emoji: EmojiSelection) => {
        if (emoji.native) {
          onSelectRef.current(emoji.native);
        }
      },
    });

    const element = picker as unknown as HTMLElement;
    element.style.setProperty("--rgb-background", GREY_RGB);
    element.style.setProperty("--rgb-input", GREY_RGB);
    element.style.backgroundColor = `rgb(${GREY_RGB})`;

    host.appendChild(element);

    return () => {
      host.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="overflow-hidden rounded-none border border-border shadow-lg"
      style={{ backgroundColor: `rgb(${GREY_RGB})` }}
    />
  );
}
