import { BufferServiceIcon } from "@/features/buffer/components/buffer-service-icon";

const SOCIALS = [
  { service: "instagram", label: "Instagram" },
  { service: "twitter", label: "Twitter" },
  { service: "tiktok", label: "Tiktok" },
  { service: "facebook", label: "Facebook" },
  { service: "threads", label: "Threads" },
] as const;

/** Hero lede diagram: Product → Content → Post → socials, stacked vertically. */
export function LandingHeroFlow() {
  return (
    <div
      className="flex w-full max-w-md flex-col items-center gap-1 text-foreground lg:max-w-[22rem] lg:justify-self-end"
      role="img"
      aria-label="Product to Content to Post to Instagram, Twitter, Tiktok, Facebook, and Threads"
    >
      <span className="font-display text-lg font-semibold tracking-tight sm:text-xl">
        Product
      </span>

      <ArrowDown />

      <span className="font-display text-lg font-semibold tracking-tight sm:text-xl">
        Content
      </span>

      <ArrowDown />

      <div className="border border-foreground px-4 py-1.5">
        <span className="text-xs font-semibold tracking-[0.18em] uppercase">
          Post
        </span>
      </div>

      <ArrowDown />

      <div className="w-full border border-foreground px-3 py-2.5 sm:px-4">
        <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4">
          {SOCIALS.map((social) => (
            <li
              key={social.service}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground sm:text-[13px]"
            >
              <BufferServiceIcon
                service={social.service}
                className="size-3.5"
              />
              {social.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ArrowDown() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 28"
      className="h-7 w-5 shrink-0 text-foreground"
      fill="none"
    >
      <path
        d="M12 2v18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M6 14l6 8 6-8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
