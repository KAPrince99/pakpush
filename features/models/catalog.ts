import type { Model } from "@/features/models/types";

export const MODEL_CATALOG: Model[] = [
  { id: "amani", name: "Amani", imageUrl: "/models/Amani.png" },
  { id: "amara", name: "Amara", imageUrl: "/models/Amara.png" },
  { id: "ayo", name: "Ayo", imageUrl: "/models/Ayo.png" },
  { id: "diego", name: "Diego", imageUrl: "/models/Diego.png" },
  { id: "iris", name: "Iris", imageUrl: "/models/Iris.png" },
  { id: "malik", name: "Malik", imageUrl: "/models/Malik.png" },
  { id: "ren", name: "Ren", imageUrl: "/models/Ren.png" },
  { id: "sade", name: "Sade", imageUrl: "/models/Sade.png" },
  { id: "zael", name: "Zael", imageUrl: "/models/Zael.png" },
  { id: "zola", name: "Zola", imageUrl: "/models/Zola.png" },
  { id: "zoya", name: "Zoya", imageUrl: "/models/Zoya.png" },
];

let userModelCatalog: Model[] = [];

export function setUserModelCatalog(models: Model[]) {
  userModelCatalog = models;
}

export function getUserModelCatalog(): Model[] {
  return userModelCatalog;
}

export function getMergedModelCatalog(): Model[] {
  return [...MODEL_CATALOG, ...userModelCatalog];
}

export function getModelById(modelId: string): Model | undefined {
  return (
    MODEL_CATALOG.find((model) => model.id === modelId) ??
    userModelCatalog.find((model) => model.id === modelId)
  );
}
