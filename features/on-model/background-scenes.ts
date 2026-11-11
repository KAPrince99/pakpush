export const ON_MODEL_BACKGROUND_SCENE_IDS = [
  "yellow-lamp",
  "shutter-street",
  "yellow-hallway",
  "red-gallery",
  "corrugated-yard",
  "red-lamp",
  "green-shutter",
  "red-autumn-wall",
] as const;

export type OnModelBackgroundSceneId =
  (typeof ON_MODEL_BACKGROUND_SCENE_IDS)[number];

export type OnModelBackgroundScene = {
  id: OnModelBackgroundSceneId;
  label: string;
  imageSrc: string;
};

export const ON_MODEL_BACKGROUND_SCENES: readonly OnModelBackgroundScene[] = [
  {
    id: "yellow-lamp",
    label: "Yellow lamp wall",
    imageSrc: "/studio/backgrounds/on-model/yellow-lamp.jpg",
  },
  {
    id: "shutter-street",
    label: "Shutter street",
    imageSrc: "/studio/backgrounds/on-model/shutter-street.jpg",
  },
  {
    id: "yellow-hallway",
    label: "Yellow hallway",
    imageSrc: "/studio/backgrounds/on-model/yellow-hallway.jpg",
  },
  {
    id: "red-gallery",
    label: "Red gallery",
    imageSrc: "/studio/backgrounds/on-model/red-gallery.jpg",
  },
  {
    id: "corrugated-yard",
    label: "Corrugated yard",
    imageSrc: "/studio/backgrounds/on-model/corrugated-yard.jpg",
  },
  {
    id: "red-lamp",
    label: "Red lamp wall",
    imageSrc: "/studio/backgrounds/on-model/red-lamp.jpg",
  },
  {
    id: "green-shutter",
    label: "Green shutter",
    imageSrc: "/studio/backgrounds/on-model/green-shutter.jpg",
  },
  {
    id: "red-autumn-wall",
    label: "Red autumn wall",
    imageSrc: "/studio/backgrounds/on-model/red-autumn-wall.jpg",
  },
] as const;

export function isOnModelBackgroundSceneId(
  value: string | null | undefined,
): value is OnModelBackgroundSceneId {
  return (
    typeof value === "string" &&
    (ON_MODEL_BACKGROUND_SCENE_IDS as readonly string[]).includes(value)
  );
}

export function getOnModelBackgroundScene(
  id: string | null | undefined,
): OnModelBackgroundScene | null {
  if (!isOnModelBackgroundSceneId(id)) {
    return null;
  }

  return (
    ON_MODEL_BACKGROUND_SCENES.find((scene) => scene.id === id) ?? null
  );
}
