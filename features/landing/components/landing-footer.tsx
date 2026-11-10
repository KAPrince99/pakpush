import Image from "next/image";
import Link from "next/link";
import {
  LANDING_BRAND,
  LANDING_COPY,
  LANDING_MARK_SRC,
  LANDING_NAV_LINKS,
  LANDING_ROUTES,
} from "@/features/landing/constants";

export function LandingFooter() {
  return (
    <footer className="border-t border-border bg-surface/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-base font-semibold tracking-tight text-foreground"
          >
            <Image
              src={LANDING_MARK_SRC}
              alt=""
              width={28}
              height={26}
              sizes="28px"
              className="size-7 shrink-0"
            />
            {LANDING_BRAND}
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {LANDING_COPY.footer.blurb}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">
            Product
          </p>
          <ul className="mt-4 space-y-2.5">
            {LANDING_NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-sm text-foreground transition hover:text-muted"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">
            Account
          </p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link
                href={LANDING_ROUTES.signIn}
                className="text-sm text-foreground transition hover:text-muted"
              >
                Sign in
              </Link>
            </li>
            <li>
              <Link
                href={LANDING_ROUTES.signUp}
                className="text-sm text-foreground transition hover:text-muted"
              >
                Get started
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl px-5 py-5 sm:px-8">
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} {LANDING_BRAND}
          </p>
        </div>
      </div>
    </footer>
  );
}
