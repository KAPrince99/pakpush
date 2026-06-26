import type { Product } from "@/features/products/types";

export const GLASSES_CATALOG: Product[] = [
  {
    id: "orange-glasses",
    name: "Orange Frame",
    color: "Orange",
    imageUrl: "/product/orange_glasses.avif",
    category: "glasses",
  },
  {
    id: "clear-glasses",
    name: "Clear Frame",
    color: "Clear",
    imageUrl: "/product/clear_glasses.avif",
    category: "glasses",
  },
  {
    id: "gray-glasses",
    name: "Gray Frame",
    color: "Gray",
    imageUrl: "/product/gray_glasses.avif",
    category: "glasses",
  },
  {
    id: "yellow-glasses",
    name: "Yellow Frame",
    color: "Yellow",
    imageUrl: "/product/yellow_glasses.avif",
    category: "glasses",
  },
];

export function getProductById(productId: string): Product | undefined {
  return GLASSES_CATALOG.find((product) => product.id === productId);
}
