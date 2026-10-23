import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";
import { useMockOutfitStudioGenerate } from "@/tests/outfitReference/helpers/generateHook";

declare global {
  // eslint-disable-next-line no-var
  var __useMockOutfitStudioGenerate: typeof useMockOutfitStudioGenerate;
}

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

vi.mock("@/hooks/outfit-generations/use-outfit-studio-generate", () => ({
  useOutfitStudioGenerate() {
    return globalThis.__useMockOutfitStudioGenerate();
  },
}));

vi.mock("@/hooks/use-download-image", () => ({
  useDownloadImage: () => ({
    download: vi.fn(),
    isDownloading: false,
    error: null,
  }),
}));

globalThis.__useMockOutfitStudioGenerate = useMockOutfitStudioGenerate;
