export type ProductCategory = "glasses";

export type ProductDimensions = {
  frameWidthMm: number;
  frameHeightMm: number;
  bridgeWidthMm: number;
  templeLengthMm: number;
  weightG: number;
};

export type Product = {
  id: string;
  name: string;
  color: string;
  imageUrl: string;
  category: ProductCategory;
  /**
   * Optional descriptive attributes used to reinforce product fidelity in the
   * generation prompt. Purely descriptive — safe to omit.
   */
  style?: string;
  fit?: string;
  frameShape?: string;
  frameMaterial?: string;
  lensDescription?: string;
  dimensions?: ProductDimensions;
  details?: string;
};
