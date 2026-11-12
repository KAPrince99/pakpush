export type CaptionStudio = "flat_lay" | "on_model" | "image_reference";

export type CaptionProductContext = {
  productImageUrls: string[];
  /**
   * Which studio prompt / hint path to use.
   * Image Reference wins over On-Model; garment studios win over Flat Lay.
   */
  studio: CaptionStudio;
  /** Clothing subtype when clothing; otherwise product category (Flat Lay). */
  productKind?: string;
  productType?: string;
  generationNote?: string;
  projectName?: string;
  /** Stored multi-product detection facts only (never invented). */
  multiProductFacts?: string;
  /**
   * On-Model / Image Reference: which garment slots the seller uploaded
   * (e.g. "top, bottom"). Caption must promote these products; styling is secondary.
   */
  selectedProducts?: string;
  platform?: string;
  instructions?: string;
  existingCaption?: string;
};
