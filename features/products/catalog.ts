import type { Product } from "@/features/products/types";

// Every variant is the same physical frame — only the lens color differs.
const SHARED_GLASSES_SPEC: Partial<Product> = {
  category: "glasses",
  style: "X7 tactical glasses",
  fit: "medium-large",
  frameMaterial: "lightweight polycarbonate",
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
    imageUrl: "/product/orange_lens.jpg",
    lensDescription: "mirrored orange polycarbonate lenses",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "clear-glasses",
    name: "Glasses with Clear Lens",
    color: "Clear",
    imageUrl: "/product/clear_glasses.avif",
    lensDescription: "clear polycarbonate lenses",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "gray-glasses",
    name: "Glasses with Gray Lens",
    color: "Gray",
    imageUrl: "/product/grey_lens.png",
    lensDescription: "mirrored gray polycarbonate lenses",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
  {
    id: "yellow-glasses",
    name: "Glasses with Yellow Lens",
    color: "Yellow",
    imageUrl: "/product/yellow_lens.png",
    lensDescription: "mirrored yellow polycarbonate lenses",
    ...SHARED_GLASSES_SPEC,
    category: "glasses",
  },
];

export function getProductById(productId: string): Product | undefined {
  return GLASSES_CATALOG.find((product) => product.id === productId);
}
