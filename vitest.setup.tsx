import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";
import { useMockImageReferenceStudioGenerate } from "@/tests/imageReference/helpers/generateHook";
import { useMockUpdateProjectName } from "@/tests/imageReference/helpers/renameHook";

declare global {
  // eslint-disable-next-line no-var
  var __useMockImageReferenceStudioGenerate: typeof useMockImageReferenceStudioGenerate;
  // eslint-disable-next-line no-var
  var __useMockUpdateProjectName: typeof useMockUpdateProjectName;
}

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

vi.mock("@/hooks/image-reference-generations/use-image-reference-studio-generate", () => ({
  useImageReferenceStudioGenerate() {
    return globalThis.__useMockImageReferenceStudioGenerate();
  },
}));

vi.mock("@/hooks/projects/use-update-project-name", () => ({
  useUpdateProjectName() {
    return globalThis.__useMockUpdateProjectName();
  },
}));

vi.mock("@/hooks/use-download-image", () => ({
  useDownloadImage: () => ({
    download: vi.fn(),
    isDownloading: false,
    error: null,
  }),
}));

globalThis.__useMockImageReferenceStudioGenerate = useMockImageReferenceStudioGenerate;
globalThis.__useMockUpdateProjectName = useMockUpdateProjectName;
