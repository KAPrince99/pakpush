import type { Model } from "@/features/models/types";

export const MODEL_CATALOG: Model[] = [
  {
    id: "model-1",
    name: "Model 01",
    imageUrl: "/models/model_1.png",
  },
  {
    id: "model-2",
    name: "Model 02",
    imageUrl: "/models/model_2.webp",
  },
  {
    id: "model-3",
    name: "Model 03",
    imageUrl: "/models/model_3.jfif",
  },
  {
    id: "model-4",
    name: "Model 04",
    imageUrl: "/models/model_4.jpg",
  },
];

export function getModelById(modelId: string): Model | undefined {
  return MODEL_CATALOG.find((model) => model.id === modelId);
}
