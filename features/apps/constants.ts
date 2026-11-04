import {
  Camera,
  FileUser,
  Frame,
  Glasses,
  ImagePlus,
  PersonStanding,
  ScanFace,
  Shirt,
  type LucideIcon,
} from "lucide-react";
import { APP_ROUTES } from "@/features/auth/constants";
import {
  FLAT_LAY_LAB_DESCRIPTION,
  FLAT_LAY_LAB_LABEL,
} from "@/features/flat-lay/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import {
  ON_MODEL_LAB_DESCRIPTION,
  ON_MODEL_LAB_LABEL,
} from "@/features/on-model/constants";

export type AppStatus = "live" | "coming_soon";
export type AppCategory = "generation" | "career";
export type ToolMedium = "image" | "video";

export type AppCatalogItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  status: AppStatus;
  category: AppCategory;
  medium?: ToolMedium;
  icon: LucideIcon;
  accentClassName: string;
  thumbnailSrc?: string;
  thumbnailAlt?: string;
};

export const APPS_CATALOG: AppCatalogItem[] = [
  {
    id: "flat-lay",
    title: FLAT_LAY_LAB_LABEL,
    description: FLAT_LAY_LAB_DESCRIPTION,
    href: APP_ROUTES.flatLay,
    status: "live",
    category: "generation",
    medium: "image",
    icon: Shirt,
    accentClassName: "from-stone-400 to-stone-700",
    thumbnailSrc: "/models/Sade.png",
    thumbnailAlt: "Product ready for a studio product photo",
  },
  {
    id: "on-model",
    title: ON_MODEL_LAB_LABEL,
    description: ON_MODEL_LAB_DESCRIPTION,
    href: APP_ROUTES.onModel,
    status: "live",
    category: "generation",
    medium: "image",
    icon: PersonStanding,
    accentClassName: "from-stone-600 to-stone-900",
    thumbnailSrc: "/models/Sade.png",
    thumbnailAlt: "Model ready for an on-model photo",
  },
  {
    id: "image-reference",
    title: IMAGE_REFERENCE_LAB_LABEL,
    description:
      "Lock a fashion photo’s scene and dress the person in your garments.",
    href: APP_ROUTES.imageReference,
    status: "live",
    category: "generation",
    medium: "image",
    icon: ImagePlus,
    accentClassName: "from-stone-500 to-stone-800",
    thumbnailSrc: "/models/Zola.png",
    thumbnailAlt: "Model in a white turtleneck ready for image reference",
  },
  {
    id: "virtual-try-on",
    title: "Virtual Try-On",
    description:
      "Put glasses on a model and generate campaign-quality fashion photos in seconds.",
    href: APP_ROUTES.studio,
    status: "live",
    category: "generation",
    medium: "image",
    icon: Glasses,
    accentClassName: "from-orange-500/90 to-amber-600/80",
    thumbnailSrc: "/landing/hero.png",
    thumbnailAlt: "Campaign try-on with mirrored orange sports glasses",
  },
  {
    id: "reference",
    title: "Reference",
    description:
      "Lock a fashion photo’s scene, drop in your model, and put your glasses on them.",
    href: APP_ROUTES.reference,
    status: "live",
    category: "generation",
    medium: "image",
    icon: Frame,
    accentClassName: "from-stone-600 to-stone-800",
    thumbnailSrc: "/landing/proof-2.png",
    thumbnailAlt: "Reference-guided fashion image",
  },
  {
    id: "model-generation",
    title: "Model Generation",
    description:
      "Upload a photo and generate a studio-ready model portrait for your campaigns.",
    href: APP_ROUTES.models,
    status: "live",
    category: "generation",
    medium: "image",
    icon: ScanFace,
    accentClassName: "from-zinc-700 to-zinc-900",
    thumbnailSrc: "/models/Amani.png",
    thumbnailAlt: "Studio model portrait",
  },
  {
    id: "glasses-campaign",
    title: "Glasses Campaign",
    description:
      "Lock a product-still campaign pose and restyle it with your glasses.",
    href: APP_ROUTES.campaign,
    status: "live",
    category: "generation",
    medium: "image",
    icon: Camera,
    accentClassName: "from-amber-700/90 to-stone-800",
    thumbnailSrc: "/landing/proof-2.png",
    thumbnailAlt: "Glasses product campaign still life",
  },
  {
    id: "apply-ai",
    title: "ApplyAI",
    description:
      "Save your resume once, then tailor it to a job without inventing experience.",
    href: APP_ROUTES.applyAi,
    status: "live",
    category: "career",
    icon: FileUser,
    accentClassName: "from-slate-700 to-zinc-900",
  },
];

export const GENERATION_APPS = APPS_CATALOG.filter(
  (app) => app.category === "generation",
);
export const CAREER_APPS = APPS_CATALOG.filter(
  (app) => app.category === "career",
);

export const TOOL_TABS = [
  { id: "all", label: "All Tools" },
  { id: "image", label: "Image Tools" },
  { id: "video", label: "Video Tools" },
] as const;

export type ToolTab = (typeof TOOL_TABS)[number]["id"];

export const TOOL_TAB_SWITCH_MS = 300;

export const TOOL_SEARCH_PARAM = "q";
