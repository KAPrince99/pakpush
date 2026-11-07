import {
  FLAT_LAY_LAB_DESCRIPTION,
  FLAT_LAY_LAB_LABEL,
} from "@/features/flat-lay/constants";
import {
  IMAGE_REFERENCE_LAB_DESCRIPTION,
  IMAGE_REFERENCE_LAB_LABEL,
} from "@/features/image-reference/constants";
import {
  ON_MODEL_LAB_DESCRIPTION,
  ON_MODEL_LAB_LABEL,
} from "@/features/on-model/constants";
import { APP_ROUTES } from "@/features/auth/constants";
import type { AppStatus, ToolMedium } from "@/features/apps/constants";

export type AppShowcaseLayout =
  | "inset"
  | "on-model-wide"
  | "on-model-stack"
  | "on-model-dress"
  | "image-reference";

/** One example card in a tool showcase row. */
export type AppShowcaseCard = {
  id: string;
  title: string;
  description: string;
  href: string;
  status: AppStatus;
  accentClassName: string;
  layout?: AppShowcaseLayout;
  /** Inset layout: large result image. */
  thumbnailSrc?: string;
  thumbnailAlt?: string;
  /** Inset layout: small input image. */
  inputSrc?: string;
  inputAlt?: string;
  /** On-model wide / stack: garment top flat. */
  topSrc?: string;
  topAlt?: string;
  /** On-model wide / stack: garment bottom flat. */
  bottomSrc?: string;
  bottomAlt?: string;
  /** On-model dress layout: single garment flat. */
  dressSrc?: string;
  dressAlt?: string;
  /** On-model: dressed model front. */
  frontSrc?: string;
  frontAlt?: string;
  /** On-model wide: dressed model back. */
  backSrc?: string;
  backAlt?: string;
  /** Shared studio backdrop for collage layouts (hex). */
  studioBg?: string;
  /** Image Reference: left REFERENCE panel. */
  referenceSrc?: string;
  referenceAlt?: string;
  /** Image Reference: right GENERATED panel. */
  generatedSrc?: string;
  generatedAlt?: string;
};

/** One Apps-page row: tool label + example cards. */
export type AppShowcaseSection = {
  id: string;
  title: string;
  description: string;
  medium: ToolMedium;
  cards: readonly AppShowcaseCard[];
};

const FLAT_LAY_ACCENT = "from-stone-400 to-stone-700";
const ON_MODEL_ACCENT = "from-stone-600 to-stone-900";
const IMAGE_REFERENCE_ACCENT = "from-stone-500 to-stone-800";

export const APP_SHOWCASE_SECTIONS: readonly AppShowcaseSection[] = [
  {
    id: "flat-lay",
    title: "Create Flat lay products, sell instantly",
    description: FLAT_LAY_LAB_DESCRIPTION,
    medium: "image",
    cards: [
      {
        id: "flat-lay-1",
        title: FLAT_LAY_LAB_LABEL,
        description: FLAT_LAY_LAB_DESCRIPTION,
        href: APP_ROUTES.flatLay,
        status: "live",
        accentClassName: FLAT_LAY_ACCENT,
        layout: "inset",
        thumbnailSrc: "/apps/showcase/flat-lay-1-result.jpg",
        thumbnailAlt: "Flat lay of a burgundy Yankees jacket",
        inputSrc: "/apps/showcase/flat-lay-1-input.jpg",
        inputAlt: "Jacket product photo before flat lay",
      },
      {
        id: "flat-lay-2",
        title: FLAT_LAY_LAB_LABEL,
        description: FLAT_LAY_LAB_DESCRIPTION,
        href: APP_ROUTES.flatLay,
        status: "live",
        accentClassName: FLAT_LAY_ACCENT,
        layout: "inset",
        thumbnailSrc: "/apps/showcase/flat-lay-2-result.webp",
        thumbnailAlt: "Clean flat lay of a bird of paradise plant",
        inputSrc: "/apps/showcase/flat-lay-2-input.png",
        inputAlt: "Plant photo in a room before flat lay",
      },
      {
        id: "flat-lay-3",
        title: FLAT_LAY_LAB_LABEL,
        description: FLAT_LAY_LAB_DESCRIPTION,
        href: APP_ROUTES.flatLay,
        status: "live",
        accentClassName: FLAT_LAY_ACCENT,
        layout: "inset",
        thumbnailSrc: "/apps/showcase/flat-lay-3-result.jpg",
        thumbnailAlt: "Clean flat lay of a tan beanie",
        inputSrc: "/apps/showcase/flat-lay-3-input.jpg",
        inputAlt: "Beanie photo before flat lay",
      },
    ],
  },
  {
    id: "on-model",
    title: "See the fit on a model, sell the look",
    description: ON_MODEL_LAB_DESCRIPTION,
    medium: "image",
    cards: [
      {
        id: "on-model-1",
        title: ON_MODEL_LAB_LABEL,
        description: ON_MODEL_LAB_DESCRIPTION,
        href: APP_ROUTES.onModel,
        status: "live",
        accentClassName: ON_MODEL_ACCENT,
        layout: "on-model-wide",
        /** Soft grey from the top jacket studio shot — shared across the collage. */
        studioBg: "#e2e6e9",
        topSrc: "/apps/showcase/on-model-1-top.jpg",
        topAlt: "Tan jacket product still",
        bottomSrc: "/apps/showcase/on-model-1-bottom.jpg",
        bottomAlt: "Cargo pants product still",
        frontSrc: "/apps/showcase/on-model-1-front.webp",
        frontAlt: "Model wearing the outfit, front view",
        backSrc: "/apps/showcase/on-model-1-back.jpg",
        backAlt: "Model wearing the outfit, back view",
      },
      {
        id: "on-model-2",
        title: ON_MODEL_LAB_LABEL,
        description: ON_MODEL_LAB_DESCRIPTION,
        href: APP_ROUTES.onModel,
        status: "live",
        accentClassName: ON_MODEL_ACCENT,
        layout: "on-model-stack",
        studioBg: "#ffffff",
        topSrc: "/apps/showcase/on-model-2-top.webp",
        topAlt: "Red flower shirt product still",
        frontSrc: "/apps/showcase/on-model-2-front.png",
        frontAlt: "Model wearing the red flower shirt",
      },
      {
        id: "on-model-3",
        title: ON_MODEL_LAB_LABEL,
        description: ON_MODEL_LAB_DESCRIPTION,
        href: APP_ROUTES.onModel,
        status: "live",
        accentClassName: ON_MODEL_ACCENT,
        layout: "on-model-dress",
        studioBg: "#f5f0e8",
        dressSrc: "/apps/showcase/on-model-3-dress.webp",
        dressAlt: "Denim dress product still",
        frontSrc: "/apps/showcase/on-model-3-front.jpg",
        frontAlt: "Model wearing the denim dress",
      },
    ],
  },
  {
    id: "image-reference",
    title: "Keep the scene, change the model and clothes",
    description: IMAGE_REFERENCE_LAB_DESCRIPTION,
    medium: "image",
    cards: [
      {
        id: "image-reference-1",
        title: IMAGE_REFERENCE_LAB_LABEL,
        description: IMAGE_REFERENCE_LAB_DESCRIPTION,
        href: APP_ROUTES.imageReference,
        status: "live",
        accentClassName: IMAGE_REFERENCE_ACCENT,
        layout: "image-reference",
        referenceSrc: "/apps/showcase/image-reference-1-reference.jpg",
        referenceAlt: "Reference fashion photo on stone steps",
        generatedSrc: "/apps/showcase/image-reference-1-generated.jpg",
        generatedAlt: "Generated look in the same scene",
      },
      {
        id: "image-reference-2",
        title: IMAGE_REFERENCE_LAB_LABEL,
        description: IMAGE_REFERENCE_LAB_DESCRIPTION,
        href: APP_ROUTES.imageReference,
        status: "live",
        accentClassName: IMAGE_REFERENCE_ACCENT,
        layout: "image-reference",
        referenceSrc: "/apps/showcase/image-reference-2-reference.jpg",
        referenceAlt: "Reference fashion photo by a wooden door",
        generatedSrc: "/apps/showcase/image-reference-2-generated.jpg",
        generatedAlt: "Generated look in the same scene",
      },
    ],
  },
];
