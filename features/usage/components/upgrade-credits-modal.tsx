"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const SUPPORT_EMAIL = "princeamanorkabutey@gmail.com";

type UpgradeCreditsModalProps = {
  open: boolean;
  onClose: () => void;
};

export function UpgradeCreditsModal({
  open,
  onClose,
}: UpgradeCreditsModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="studio-tour-backdrop-in fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-credits-title"
        className={cn(
          "buffer-connected-pop relative w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-lg sm:p-7",
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close"
          className="absolute top-3 right-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-hover hover:text-foreground"
          onClick={onClose}
        >
          <X className="size-4" aria-hidden />
        </button>

        <h2
          id="upgrade-credits-title"
          className="pr-8 text-xl font-semibold tracking-tight text-foreground"
        >
          Need more credits?
        </h2>

        <div className="mt-4 space-y-3 text-sm leading-6 text-muted">
          <p>
            You&apos;ve used your available credits, but there&apos;s more you
            can do with Pakpush.
          </p>
          <p>We&apos;re working on paid plans and they&apos;re coming soon.</p>
          <p>
            Need more credits before then? Get in touch with us and we&apos;ll
            be happy to help.
          </p>
        </div>

        <div className="mt-6 space-y-2 text-sm leading-6">
          <p className="text-foreground">
            Contact us —{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="break-all font-medium text-link underline-offset-2 hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
          <p className="text-xs text-muted italic">Paid plans coming soon.</p>
        </div>
      </div>
    </div>
  );
}
