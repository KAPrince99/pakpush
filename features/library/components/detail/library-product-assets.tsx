import { LibraryAssetRow } from "@/features/library/components/library-asset-row";

type LibraryProductAssetsProps = {
  productImageUrls: string[] | null;
  /** Fallback when productImageUrls is empty (legacy top/bottom fronts). */
  topFrontUrl?: string | null;
  bottomFrontUrl?: string | null;
};

function urlsForAssets({
  productImageUrls,
  topFrontUrl,
  bottomFrontUrl,
}: LibraryProductAssetsProps): string[] {
  if (productImageUrls && productImageUrls.length > 0) {
    return productImageUrls;
  }

  return [topFrontUrl, bottomFrontUrl].filter(
    (url): url is string => Boolean(url),
  );
}

export function LibraryProductAssets(props: LibraryProductAssetsProps) {
  const urls = urlsForAssets(props);

  return (
    <>
      {urls.map((url, index) => (
        <LibraryAssetRow
          key={`${url}-${index}`}
          src={url}
          label="Product"
          name={`Photo ${index + 1}`}
        />
      ))}
    </>
  );
}
