export type ProductCategory = "glasses";

export type UploadedProduct = {
  file: File;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
};

export type ActiveProduct = {
  imageUrl: string;
  name: string;
  color: string;
  source: "preset" | "upload";
  fileName?: string;
};

export type ProductDimensions = {
  frameWidthMm: number;
  frameHeightMm: number;
  bridgeWidthMm: number;
  templeLengthMm: number;
  weightG: number;
};

/** Named packshot of the same frame from a specific camera angle. */
export type ProductAngleImage = {
  id: string;
  label: string;
  imageUrl: string;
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
  /**
   * Optional second packshot of the SAME frame in a colorway where the
   * lens/frame boundary is clearly visible. Sent to the image model as a
   * geometry-only reference for variants whose dark lenses blend into the
   * frame and get rendered oversized.
   */
  shapeReferenceImageUrl?: string;
  /**
   * Side/three-quarter packshot of this same SKU. Sent with try-on so the
   * model copies real temple, hinge, and wrap instead of inventing a side.
   */
  sideImageUrl?: string;
  /**
   * Multi-angle identity packshots for the same physical frame. Used by
   * Glasses Campaign as supporting views.
   */
  angleImages?: ProductAngleImage[];
  /**
   * Authoritative frame packshot for Glasses Campaign. Always sent as the
   * frame identity image — silhouette/thickness/body come from this file.
   */
  frameImageUrl?: string;
};
