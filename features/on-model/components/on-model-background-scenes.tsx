"use client";

import { AppImage } from "@/components/ui/app-image";
import {
  ON_MODEL_BACKGROUND_SCENES,
  type OnModelBackgroundSceneId,
} from "@/features/on-model/background-scenes";
import { cn } from "@/lib/utils";

export function OnModelBackgroundScenes({
  value,
  disabled = false,
  onChange,
  showHeader = true,
}: {
  value: OnModelBackgroundSceneId | null;
  disabled?: boolean;
  onChange: (sceneId: OnModelBackgroundSceneId) => void;
  showHeader?: boolean;
}) {
  return (
    <div className="space-y-2">
      {showHeader ? (
        <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
          Scenes
        </p>
      ) : null}
      <div
        role="radiogroup"
        aria-label="Real-life scenes"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {ON_MODEL_BACKGROUND_SCENES.map((scene) => {
          const selected = value === scene.id;

          return (
            <button
              key={scene.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(scene.id)}
              className={cn(
                "relative aspect-[3/4] overflow-hidden border text-left transition-colors",
                selected
                  ? "border-foreground ring-1 ring-foreground"
                  : "border-border hover:border-foreground/40",
                disabled && "pointer-events-none opacity-50",
              )}
            >
              <AppImage
                src={scene.imageSrc}
                alt={scene.label}
                fill
                sizes="120px"
                className="object-cover"
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1.5 py-1 text-[10px] font-medium leading-tight text-white">
                {scene.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
