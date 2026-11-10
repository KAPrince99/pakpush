import {
  ON_MODEL_BOTTOM_SAMPLE_PHOTOS,
  ON_MODEL_TOP_SAMPLE_PHOTOS,
} from "@/features/on-model/sample-photos";
import type { StudioSamplePhoto } from "@/features/studio-shell/sample-photos";

export const IMAGE_REFERENCE_SAMPLE_PHOTOS: readonly StudioSamplePhoto[] = [
  {
    id: "image-reference-green-shorts",
    label: "Green shorts",
    src: "/apps/showcase/image-reference-presets/green-shorts-street.jpg",
    alt: "Woman in green athletic shorts on a city street",
  },
  {
    id: "image-reference-market-yellow",
    label: "Market look",
    src: "/apps/showcase/image-reference-presets/market-yellow-tank.jpg",
    alt: "Woman in yellow tank and grey shorts at a market stall",
  },
  {
    id: "image-reference-studio-patchwork",
    label: "Studio look",
    src: "/apps/showcase/image-reference-presets/studio-patchwork.jpg",
    alt: "Man in patchwork sweater and mustard trousers seated in studio",
  },
  {
    id: "image-reference-forest-sweater",
    label: "Forest sweater",
    src: "/apps/showcase/image-reference-presets/forest-striped-sweater.jpg",
    alt: "Man in striped sweater and glasses against a forest backdrop",
  },
  {
    id: "image-reference-striped-trousers",
    label: "Striped trousers",
    src: "/apps/showcase/image-reference-presets/striped-trousers.jpg",
    alt: "Woman in striped wide-leg trousers on stone steps",
  },
  {
    id: "image-reference-cargo-pants",
    label: "Cargo pants",
    src: "/apps/showcase/image-reference-presets/cargo-pants-red.jpg",
    alt: "Woman in cargo pants against a red wall",
  },
  {
    id: "image-reference-beanie",
    label: "Beanie close-up",
    src: "/apps/showcase/image-reference-presets/beanie-closeup.jpg",
    alt: "Man in striped beanie against colorful beanies",
  },
  {
    id: "image-reference-cargo-skirt",
    label: "Cargo skirt",
    src: "/apps/showcase/image-reference-presets/cargo-skirt.jpg",
    alt: "Woman in khaki cargo skirt by graffiti wall",
  },
];

export const IMAGE_REFERENCE_TOP_SAMPLE_PHOTOS = ON_MODEL_TOP_SAMPLE_PHOTOS;
export const IMAGE_REFERENCE_BOTTOM_SAMPLE_PHOTOS =
  ON_MODEL_BOTTOM_SAMPLE_PHOTOS;
