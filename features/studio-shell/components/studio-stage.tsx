import type { ReactNode } from "react";
import type { StudioView } from "@/features/studio-shell/constants";

type StudioStageProps = {
  view: StudioView;
  studio: ReactNode;
  results: ReactNode;
};

export function StudioStage({ view, studio, results }: StudioStageProps) {
  return view === "results" ? results : studio;
}
