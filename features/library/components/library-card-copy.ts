import { FLAT_LAY_LAB_LABEL } from "@/features/flat-lay/constants";
import { IMAGE_REFERENCE_LAB_LABEL } from "@/features/image-reference/constants";
import { ON_MODEL_LAB_LABEL } from "@/features/on-model/constants";
import { VIRTUAL_TRY_ON_LAB_LABEL } from "@/features/virtual-try-on/constants";
import {
  formatGenerationDate,
  getCampaignProductName,
  getFlatLayLibrarySummary,
  getGenerationModelName,
  getGenerationProductName,
  getImageReferenceGarmentSummary,
  getOptionalGenerationModelName,
} from "@/features/library/utils";
import type { LibraryItem } from "@/features/library/types";

export type LibraryCardCopy = {
  ariaLabel: string;
  selectLabel: string;
  imageAlt: string;
  title: string;
  subtitle: string;
};

export function getLibraryCardCopy(item: LibraryItem): LibraryCardCopy {
  const createdAt = formatGenerationDate(item.createdAt);
  const dateSuffix = createdAt ? ` \u00b7 ${createdAt}` : "";

  if (item.kind === "model") {
    return {
      ariaLabel: "View studio model portrait",
      selectLabel: "studio model portrait",
      imageAlt: "Studio model portrait",
      title: "Studio portrait",
      subtitle: `Model Generation${dateSuffix}`,
    };
  }

  if (item.kind === "reference") {
    const productName = getGenerationProductName(item.generation);
    const modelName = getGenerationModelName(item.generation);

    return {
      ariaLabel: `View ${productName} reference shot`,
      selectLabel: `${productName} reference shot`,
      imageAlt: `${productName} reference shot`,
      title: productName,
      subtitle: `Reference \u00b7 ${modelName}${item.generation.clothingImageUrl ? " \u00b7 Top" : ""}${dateSuffix}`,
    };
  }

  if (item.kind === "campaign") {
    const productName = getCampaignProductName(item.generation);

    return {
      ariaLabel: `View ${productName} campaign shot`,
      selectLabel: `${productName} campaign shot`,
      imageAlt: `${productName} campaign shot`,
      title: productName,
      subtitle: `Glasses Campaign${dateSuffix}`,
    };
  }

  if (item.kind === "on-model") {
    const title = item.projectName?.trim() || ON_MODEL_LAB_LABEL;
    const modelName = getOptionalGenerationModelName(item.generation);
    const garments = getImageReferenceGarmentSummary(item.generation);
    const details = [ON_MODEL_LAB_LABEL, modelName, garments || null]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${title}`,
      selectLabel: title,
      imageAlt: `Generated ${title}`,
      title,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  if (item.kind === "image-reference") {
    const title = item.projectName?.trim() || IMAGE_REFERENCE_LAB_LABEL;
    const modelName = getOptionalGenerationModelName(item.generation);
    const garments = getImageReferenceGarmentSummary(item.generation);
    const details = [IMAGE_REFERENCE_LAB_LABEL, modelName, garments || null]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${title}`,
      selectLabel: title,
      imageAlt: `Generated ${title}`,
      title,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  if (item.kind === "flat-lay") {
    const title = item.projectName?.trim() || FLAT_LAY_LAB_LABEL;
    const summary = getFlatLayLibrarySummary(
      item.generation,
      item.batchSize,
    );
    const details = [FLAT_LAY_LAB_LABEL, summary || null]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${title}`,
      selectLabel: title,
      imageAlt: `Generated ${title}`,
      title,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  const productName = getGenerationProductName(item.generation);
  const modelName = getGenerationModelName(item.generation);

  if (item.virtualTryOn) {
    const title = item.projectName?.trim() || productName;
    const details = [
      VIRTUAL_TRY_ON_LAB_LABEL,
      modelName,
      item.generation.clothingImageUrl ? "Top" : null,
    ]
      .filter(Boolean)
      .join(" \u00b7 ");

    return {
      ariaLabel: `View ${title}`,
      selectLabel: title,
      imageAlt: `${productName} try-on`,
      title,
      subtitle: `${details}${dateSuffix}`,
    };
  }

  return {
    ariaLabel: `View ${productName} try-on`,
    selectLabel: `${productName} try-on`,
    imageAlt: `${productName} try-on`,
    title: productName,
    subtitle: `${modelName}${item.generation.clothingImageUrl ? " \u00b7 Top" : ""}${dateSuffix}`,
  };
}
