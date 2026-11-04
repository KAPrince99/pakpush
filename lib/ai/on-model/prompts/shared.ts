export const IMAGE_ORDINALS = ["first", "second", "third"] as const;

export type OnModelImageOrdinal = (typeof IMAGE_ORDINALS)[number];
