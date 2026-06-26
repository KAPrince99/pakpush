export type ProductCategory = "glasses";

export type Product = {
  id: string;
  name: string;
  color: string;
  imageUrl: string;
  category: ProductCategory;
};
