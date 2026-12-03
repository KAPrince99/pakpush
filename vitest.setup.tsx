import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";
import {
  useMockBufferChannels,
  useMockBufferConnection,
  useMockDeletePrepareContentDraft,
  useMockLatestBufferPublish,
  useMockPostBufferPublishAgain,
  useMockPrepareContentDrafts,
  useMockPublishPreparedBufferPosts,
  useMockQueueBufferPost,
  useMockSavePrepareContentDraft,
} from "@/tests/imageReference/helpers/bufferHook";
import { useMockFlatLayStudioGenerate } from "@/tests/flatLay/helpers/generateHook";
import { useMockImageReferenceStudioGenerate } from "@/tests/imageReference/helpers/generateHook";
import { useMockOnModelStudioGenerate } from "@/tests/onModel/helpers/generateHook";
import { useMockUpdateProjectName } from "@/tests/imageReference/helpers/renameHook";

declare global {
  // eslint-disable-next-line no-var
  var __useMockImageReferenceStudioGenerate: typeof useMockImageReferenceStudioGenerate;
  // eslint-disable-next-line no-var
  var __useMockOnModelStudioGenerate: typeof useMockOnModelStudioGenerate;
  // eslint-disable-next-line no-var
  var __useMockFlatLayStudioGenerate: typeof useMockFlatLayStudioGenerate;
  // eslint-disable-next-line no-var
  var __useMockUpdateProjectName: typeof useMockUpdateProjectName;
  // eslint-disable-next-line no-var
  var __useMockBufferConnection: typeof useMockBufferConnection;
  // eslint-disable-next-line no-var
  var __useMockBufferChannels: typeof useMockBufferChannels;
}

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    onError,
    onLoad,
  }: {
    src: string;
    alt: string;
    onError?: () => void;
    onLoad?: () => void;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} onError={onError} onLoad={onLoad} />
  ),
}));

vi.mock("@/hooks/image-reference-generations/use-image-reference-studio-generate", () => ({
  useImageReferenceStudioGenerate() {
    return globalThis.__useMockImageReferenceStudioGenerate();
  },
}));

vi.mock("@/hooks/on-model-generations/use-on-model-studio-generate", () => ({
  useOnModelStudioGenerate() {
    return globalThis.__useMockOnModelStudioGenerate();
  },
}));

vi.mock("@/hooks/flat-lay-generations/use-flat-lay-studio-generate", () => ({
  useFlatLayStudioGenerate() {
    return globalThis.__useMockFlatLayStudioGenerate();
  },
}));

vi.mock("@/hooks/projects/use-update-project-name", () => ({
  useUpdateProjectName() {
    return globalThis.__useMockUpdateProjectName();
  },
}));

vi.mock("@/hooks/buffer/use-buffer-connection", () => ({
  useBufferConnection() {
    return globalThis.__useMockBufferConnection();
  },
}));

vi.mock("@/hooks/buffer/use-buffer-channels", () => ({
  useBufferChannels() {
    return globalThis.__useMockBufferChannels();
  },
}));

vi.mock("@/hooks/buffer/use-publish-buffer-post", () => ({
  usePublishBufferPost() {
    return useMockQueueBufferPost();
  },
  usePostBufferPublishAgain() {
    return useMockPostBufferPublishAgain();
  },
  usePublishPreparedBufferPosts() {
    return useMockPublishPreparedBufferPosts();
  },
}));

vi.mock("@/hooks/buffer/use-latest-buffer-publish", () => ({
  useLatestBufferPublish() {
    return useMockLatestBufferPublish();
  },
}));

vi.mock("@/hooks/buffer/use-prepare-content-drafts", () => ({
  usePrepareContentDrafts(enabled = true) {
    return useMockPrepareContentDrafts(enabled);
  },
  useSavePrepareContentDraft() {
    return useMockSavePrepareContentDraft();
  },
  useDeletePrepareContentDraft() {
    return useMockDeletePrepareContentDraft();
  },
}));

vi.mock("@/hooks/studio/use-studio-publish-images", () => ({
  STUDIO_PUBLISH_IMAGE_PAGE_SIZE: 24,
  useStudioPublishImages() {
    return {
      data: { pages: [{ items: [], hasMore: false }] },
      isListLoading: false,
      isPending: false,
      isError: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
    };
  },
}));

vi.mock("@/hooks/use-download-image", () => ({
  useDownloadImage: () => ({
    download: vi.fn(),
    isDownloading: false,
    error: null,
  }),
}));

vi.mock("@/server/queries/library/get-latest-library-image", () => ({
  getLatestLibraryImageQuery: async () => null,
}));

globalThis.__useMockImageReferenceStudioGenerate = useMockImageReferenceStudioGenerate;
globalThis.__useMockOnModelStudioGenerate = useMockOnModelStudioGenerate;
globalThis.__useMockFlatLayStudioGenerate = useMockFlatLayStudioGenerate;
globalThis.__useMockUpdateProjectName = useMockUpdateProjectName;
globalThis.__useMockBufferConnection = useMockBufferConnection;
globalThis.__useMockBufferChannels = useMockBufferChannels;
