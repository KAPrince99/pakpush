"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

function normalizeService(service: string) {
  return service.trim().toLowerCase();
}

export function BufferServiceIcon({
  service,
  className,
}: {
  service: string;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const key = normalizeService(service);
  const iconClass = cn("size-4", className);

  if (key === "instagram") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <defs>
          <radialGradient id={gradientId} cx="30%" cy="107%" r="150%">
            <stop offset="0%" stopColor="#fdf497" />
            <stop offset="5%" stopColor="#fdf497" />
            <stop offset="45%" stopColor="#fd5949" />
            <stop offset="60%" stopColor="#d6249f" />
            <stop offset="90%" stopColor="#285AEB" />
          </radialGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="5" fill={`url(#${gradientId})`} />
        <rect
          x="6"
          y="6"
          width="12"
          height="12"
          rx="4"
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="12" r="3.2" fill="none" stroke="#fff" strokeWidth="1.8" />
        <circle cx="16.4" cy="7.6" r="1.1" fill="#fff" />
      </svg>
    );
  }

  if (key === "facebook") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#1877F2" />
        <path
          fill="#fff"
          d="M14.5 8.5V6.8c0-.7.5-1.3 1.2-1.3H18V3h-2.4C12.8 3 11 4.8 11 7.1v1.4H9v2.7h2V21h3.5v-9.8h2.4l.6-2.7z"
        />
      </svg>
    );
  }

  if (key === "linkedin") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#0A66C2" />
        <path
          fill="#fff"
          d="M7.4 10.1H5.2V18h2.2zm.1-2.5a1.3 1.3 0 1 1-2.5 0 1.3 1.3 0 0 1 2.5 0zM18.8 18h-2.2v-4.3c0-1 0-2.4-1.5-2.4s-1.7 1.1-1.7 2.3V18h-2.2v-7.9h2.1v1.1h0c.3-.6 1.1-1.5 2.6-1.5 2.7 0 3.2 1.8 3.2 4.1z"
        />
      </svg>
    );
  }

  if (key === "twitter" || key === "x") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#000" />
        <path
          fill="#fff"
          d="M16.4 6H18l-4.6 5.3L18.8 18h-3.9l-3.1-4L8.2 18H6.6l4.9-5.6L6.2 6h4l2.8 3.7z"
        />
      </svg>
    );
  }

  if (key === "tiktok") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#000" />
        <path
          fill="#25F4EE"
          d="M14.2 5h1.7c.2 1.4 1 2.6 2.2 3.3v1.9a5.4 5.4 0 0 1-2.2-.6"
        />
        <path
          fill="#FE2C55"
          d="M14.2 10.8v4.4a4.6 4.6 0 1 1-4.6-4.6c.2 0 .5 0 .7.1v1.9a2.7 2.7 0 1 0 2 2.6v-8.2h1.9z"
        />
        <path
          fill="#fff"
          d="M13.9 10.5v4.4a4.6 4.6 0 1 1-4.6-4.6c.2 0 .5 0 .7.1v1.9a2.7 2.7 0 1 0 2 2.6V5h1.9c.2 1.4 1 2.6 2.2 3.3v1.9a5.4 5.4 0 0 1-2.2-.6z"
        />
      </svg>
    );
  }

  if (key === "youtube") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#FF0000" />
        <path fill="#fff" d="M10 8.8v6.4L15.6 12z" />
      </svg>
    );
  }

  if (key === "pinterest") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="10" fill="#E60023" />
        <path
          fill="#fff"
          d="M12.4 6.2c-2.9 0-4.9 1.9-4.9 4.4 0 1.9 1.1 3.5 2.7 3.5.4 0 .8-.2.9-.5l.2-.8.3-1.1c.1-.2 0-.3-.1-.4-.3-.3-.5-.8-.5-1.3 0-1.3 1-2.3 2.4-2.3 1.3 0 2.2.9 2.2 2.2 0 1.7-.7 2.9-1.8 2.9-.6 0-1-.5-.9-1.1l.3-1.3c.1-.4.2-.8.2-1.1 0-.5-.3-.9-.8-.9-.6 0-1.2.7-1.2 1.6 0 .5.2 1 .2 1l-.9 3.7c-.2.9 0 2 .1 2.4.7 1.1 1.9.9 2.5.8 1.9-.4 3.4-2.1 3.4-4.5 0-2.5-1.8-4.5-4.6-4.5z"
        />
      </svg>
    );
  }

  if (key === "threads") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#000" />
        <path
          fill="none"
          stroke="#fff"
          strokeWidth="1.6"
          d="M8.5 8.8c1-1.2 2.3-1.8 3.8-1.8 2.7 0 4.5 1.7 4.5 4.3 0 3.1-2.1 5.3-5.3 5.3-2.1 0-3.9-1-4.5-2.6"
        />
      </svg>
    );
  }

  return (
    <svg aria-hidden viewBox="0 0 24 24" className={iconClass}>
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#6B7280" />
      <circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        d="M6.5 12h11M12 6.5c1.8 1.7 1.8 9.3 0 11M12 6.5c-1.8 1.7-1.8 9.3 0 11"
      />
    </svg>
  );
}
