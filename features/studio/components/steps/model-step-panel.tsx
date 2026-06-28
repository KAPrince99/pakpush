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
    <Card>
      <CardHeader>
        <CardTitle>Model</CardTitle>
        <CardDescription>
          Pick a preset or upload a portrait.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SelectedModelSummary />
        <ModelUploadZone />
        <ModelCatalog />
      </CardContent>
    </Card>
  );
}
