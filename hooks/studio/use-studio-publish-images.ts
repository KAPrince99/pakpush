"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery } from "@tanstack/react-query";
import { STUDIO_PUBLISH_IMAGE_PAGE_SIZE } from "@/lib/buffer/studio-publish-images";
import { bufferKeys } from "@/lib/query/keys";
import { listStudioPublishImagesQuery } from "@/server/queries/buffer/list-studio-publish-images";

export { STUDIO_PUBLISH_IMAGE_PAGE_SIZE };

export function useStudioPublishImages() {
  const { isLoaded, isSignedIn } = useAuth();

  const query = useInfiniteQuery({
    queryKey: bufferKeys.studioImages(),
    queryFn: ({ pageParam }) =>
      listStudioPublishImagesQuery({
        limit: STUDIO_PUBLISH_IMAGE_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length * STUDIO_PUBLISH_IMAGE_PAGE_SIZE : undefined,
    enabled: isLoaded && isSignedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    retry: 1,
  });

  const isListLoading =
    !isLoaded ||
    (Boolean(isSignedIn) &&
      (query.isLoading || (query.isPending && query.data === undefined)));

  return {
    ...query,
    isListLoading,
  };
}
