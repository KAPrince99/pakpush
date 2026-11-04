import { LibraryAssetRow } from "@/features/library/components/library-asset-row";

type LibraryGarmentAssetsProps = {
  topFrontUrl: string | null;
  topBackUrl: string | null;
  bottomFrontUrl: string | null;
  bottomBackUrl: string | null;
};

export function LibraryGarmentAssets({
  topFrontUrl,
  topBackUrl,
  bottomFrontUrl,
  bottomBackUrl,
}: LibraryGarmentAssetsProps) {
  return (
    <>
      {topFrontUrl ? (
        <LibraryAssetRow src={topFrontUrl} label="Top" name="Front" />
      ) : null}
      {topBackUrl ? (
        <LibraryAssetRow src={topBackUrl} label="Top" name="Back" />
      ) : null}
      {bottomFrontUrl ? (
        <LibraryAssetRow src={bottomFrontUrl} label="Bottom" name="Front" />
      ) : null}
      {bottomBackUrl ? (
        <LibraryAssetRow src={bottomBackUrl} label="Bottom" name="Back" />
      ) : null}
    </>
  );
}
