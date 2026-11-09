"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import {
  LANDING_BRAND,
  LANDING_MARK_SRC,
  LANDING_NAV_LINKS,
  LANDING_ROUTES,
} from "@/features/landing/constants";
import { LandingCtaLink } from "@/features/landing/components/landing-cta-link";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { cn } from "@/lib/utils";

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[auto_1fr] items-center gap-4 px-5 sm:h-16 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 justify-self-start text-base font-semibold tracking-tight text-foreground"
        >
          <Image
            src={LANDING_MARK_SRC}
            alt=""
            width={28}
            height={26}
            className="size-7 shrink-0"
            priority
          />
          {LANDING_BRAND}
        </Link>

        <nav
          aria-label="Site"
          className="hidden items-center justify-self-center gap-6 md:flex lg:gap-8"
        >
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-muted transition hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-3">
          <Link
            href={LANDING_ROUTES.signIn}
            className="hidden text-sm text-muted transition hover:text-foreground md:inline"
          >
            Sign in
          </Link>
          <LandingCtaLink href={LANDING_ROUTES.signUp} className="h-9 px-4">
            Get started
          </LandingCtaLink>
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center text-foreground md:hidden"
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
            <span className="sr-only">
              {open ? "Close navigation" : "Open navigation"}
            </span>
          </button>
        </div>
      </div>

      <div
        id="landing-mobile-nav"
        className={cn(
          "border-t border-border bg-background md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <nav
          aria-label="Site"
          className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-4 sm:px-8"
        >
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-1 py-2.5 text-sm text-foreground"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <Link
            href={LANDING_ROUTES.signIn}
            className="px-1 py-2.5 text-sm text-foreground"
            onClick={() => setOpen(false)}
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
