"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ModelCatalog } from "@/features/studio/components/model-catalog";
import { ModelUploadZone } from "@/features/studio/components/model-upload-zone";
import { SelectedModelSummary } from "@/features/studio/components/selected-model-summary";

export function ModelStepPanel() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Model</CardTitle>
        <CardDescription>
          Pick a preset model or upload a clear portrait facing the camera.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <SelectedModelSummary />
        <ModelUploadZone />
        <ModelCatalog />
      </CardContent>
    </Card>
  );
}
