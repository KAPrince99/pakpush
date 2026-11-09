import Link from "next/link";
import { cn } from "@/lib/utils";

type LandingCtaLinkProps = {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
};

const variantStyles = {
  primary:
    "bg-primary text-primary-foreground hover:opacity-90",
  secondary:
    "border border-border bg-surface text-foreground hover:bg-hover",
  ghost: "text-muted hover:text-foreground",
} as const;

export function LandingCtaLink({
  href,
  children,
  variant = "primary",
  className,
}: LandingCtaLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-11 items-center justify-center px-5 text-sm font-semibold transition",
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
