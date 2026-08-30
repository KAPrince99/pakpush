"use client";

import { useStudioStore } from "@/features/studio/store/studio-store";
import { ClothingStepPanel } from "@/features/studio/components/steps/clothing-step-panel";
import { GenerateStepPanel } from "@/features/studio/components/steps/generate-step-panel";
import { ModelStepPanel } from "@/features/studio/components/steps/model-step-panel";
import { ProductStepPanel } from "@/features/studio/components/steps/product-step-panel";

const stepPanels = {
  model: ModelStepPanel,
  product: ProductStepPanel,
  clothing: ClothingStepPanel,
  generate: GenerateStepPanel,
} as const;

export function StudioSidePanel() {
  const activeStep = useStudioStore((state) => state.activeStep);
  const StepPanel = stepPanels[activeStep];

  return (
    <aside
      aria-label="Studio controls"
      className="w-full shrink-0 lg:w-[360px] xl:w-[400px]"
    >
      <StepPanel />
    </aside>
  );
}
