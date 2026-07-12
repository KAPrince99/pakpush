import { APP_ROUTES } from "@/features/auth/constants";

export type AppStatus = "live" | "coming_soon";

export type AppCatalogItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  status: AppStatus;
  featured?: boolean;
  accentClassName: string;
  thumbnailSrc?: string;
  thumbnailAlt?: string;
};

export const APPS_CATALOG: AppCatalogItem[] = [
  {
    id: "virtual-try-on",
    title: "Virtual Try-On",
    description:
      "Put glasses on a model and generate campaign-quality fashion photos in seconds.",
    href: APP_ROUTES.studio,
    status: "live",
    featured: true,
    accentClassName: "from-orange-500/90 to-amber-600/80",
    thumbnailSrc: "/landing/hero.png",
    thumbnailAlt: "Campaign try-on with mirrored orange sports glasses",
  },
  {
    id: "model-generation",
    title: "Model Generation",
    description:
      "Upload a photo and generate a studio-ready model portrait for your campaigns.",
    href: APP_ROUTES.models,
    status: "live",
    featured: true,
    accentClassName: "from-zinc-700 to-zinc-900",
    thumbnailSrc: "/models/Amani.png",
    thumbnailAlt: "Studio model portrait",
  },
  {
    id: "reference",
    title: "Reference",
    description:
      "Generate new images guided by a reference photo. Coming soon.",
    href: "#",
    status: "coming_soon",
    accentClassName: "from-stone-600 to-stone-800",
    thumbnailSrc: "/landing/proof-2.png",
    thumbnailAlt: "Reference-guided fashion image",
  },
];

export const FEATURED_APPS = APPS_CATALOG.filter((app) => app.featured);
export const TOOL_APPS = APPS_CATALOG;
