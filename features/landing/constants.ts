import { AUTH_ROUTES } from "@/features/auth/constants";

export const LANDING_BRAND = "Pak Studios";

export const LANDING_COPY = {
  headline: "Campaign try-ons, generated instantly.",
  support:
    "Put your product on real faces — studio-quality fashion photos without a photoshoot.",
  proofTitle: "Campaign try-ons, not overlays.",
  proofSteps: "Model → product → generate",
  closing: "Open the studio and generate your first campaign photo.",
  openStudio: "Open Studio",
  signIn: "Sign in",
} as const;

export const LANDING_ROUTES = {
  openStudio: AUTH_ROUTES.signUp,
  signIn: AUTH_ROUTES.signIn,
} as const;

export const LANDING_IMAGES = {
  hero: {
    src: "/landing/hero.png",
    alt: "Model wearing mirrored orange sports glasses — Pak Studios try-on",
  },
  proof: [
    {
      src: "/landing/proof-1.png",
      alt: "Campaign try-on with orange mirrored sports glasses",
    },
    {
      src: "/landing/proof-2.png",
      alt: "Campaign try-on portrait with wraparound sports eyewear",
    },
    {
      src: "/landing/proof-3.png",
      alt: "Campaign try-on with fiery mirrored lenses",
    },
  ],
} as const;
