import type { Product, ProductAngleImage } from "@/features/products/types";

/**
 * Shared multi-angle identity packshots for the X7 frame.
 * Shot with orange lenses; Glasses Campaign still uses these for frame
 * identity. Try-on / Reference use per-SKU front packshots baked from
 * packshot-orange-clean.png with only the lens color changed.
 */
export const ORANGE_ANGLE_IMAGES: ProductAngleImage[] = [
  {
    id: "front",
    label: "front",
    imageUrl: "/product/angles/orange/front.png",
  },
  {
    id: "three-quarter",
    label: "three-quarter",
    imageUrl: "/product/angles/orange/three-quarter.png",
  },
  {
    id: "side-folded",
    label: "side folded",
    imageUrl: "/product/angles/orange/side-folded.png",
  },
  {
    id: "top-diagonal",
    label: "top diagonal",
    imageUrl: "/product/angles/orange/top-diagonal.png",
  },
  {
    id: "top-interior",
    label: "top interior",
    imageUrl: "/product/angles/orange/top-interior.png",
  },
];

/** Frame lock packshot for Glasses Campaign generation. */
export const FRAME_IDENTITY_IMAGE_URL =
  "/product/angles/orange/top-diagonal.png";

// Every variant is the same physical frame — only the lens color differs.
const SHARED_GLASSES_SPEC: Partial<Product> = {
  category: "glasses",
  style: "X7 tactical glasses",
  fit: "medium-large",
  frameMaterial: "lightweight polycarbonate",
  frameImageUrl: FRAME_IDENTITY_IMAGE_URL,
  angleImages: ORANGE_ANGLE_IMAGES,
  dimensions: {
    frameWidthMm: 145,
    frameHeightMm: 46,
    bridgeWidthMm: 28,
    templeLengthMm: 120,
    weightG: 37,
  },
};

export const GLASSES_CATALOG: Product[] = [
  {
    id: "orange-glasses",
    name: "Glasses with Orange Lens",
    color: "Orange",
    imageUrl: "/product/packshot-orange-clean.png",
    lensDescription: "mirrored orange-gold sports iridium lenses",
    sideImageUrl: "/product/packshot-orange-angle.png",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "clear-glasses",
    name: "Glasses with Clear Lens",
    color: "Clear",
    imageUrl: "/product/packshot-clear-clean.png",
    lensDescription: "clear non-reflective polycarbonate lenses",
    sideImageUrl: "/product/packshot-clear-angle.png",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "gray-glasses",
    name: "Glasses with Gray Lens",
    color: "Gray",
    imageUrl: "/product/packshot-grey-clean.png",
    lensDescription: "mirrored gray sports iridium lenses",
    sideImageUrl: "/product/packshot-grey-angle.png",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "yellow-glasses",
    name: "Glasses with Yellow Lens",
    color: "Yellow",
    imageUrl: "/product/packshot-yellow-clean.png",
    lensDescription: "tinted yellow non-reflective polycarbonate lenses",
    sideImageUrl: "/product/packshot-yellow-angle.png",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
];

export function getProductById(productId: string): Product | undefined {
  return GLASSES_CATALOG.find((product) => product.id === productId);
}
