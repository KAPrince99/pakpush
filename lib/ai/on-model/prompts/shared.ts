export const IMAGE_ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
] as const;

export type OnModelImageOrdinal = (typeof IMAGE_ORDINALS)[number];
