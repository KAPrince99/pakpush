import type { Metadata } from "next";
import {
  LANDING_BRAND,
  LANDING_DESCRIPTION,
  LandingPage,
} from "@/features/landing";

export const metadata: Metadata = {
  title: `${LANDING_BRAND} | Product content and posts for all socials`,
  description: LANDING_DESCRIPTION,
  openGraph: {
    title: `${LANDING_BRAND} | Product content and posts for all socials`,
    description: LANDING_DESCRIPTION,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${LANDING_BRAND} | Product content and posts for all socials`,
    description: LANDING_DESCRIPTION,
  },
};

export default function Home() {
  return <LandingPage />;
}
