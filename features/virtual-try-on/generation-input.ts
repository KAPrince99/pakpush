import {
  VIRTUAL_TRY_ON_PRODUCT_IDS,
  VIRTUAL_TRY_ON_SESSION_TITLE,
} from "@/features/virtual-try-on/constants";
import type { UploadedGlasses } from "@/features/virtual-try-on/types";
import type { UploadedModel } from "@/features/models/types";
import type { CreateVirtualTryOnGenerationActionInput } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";

type ProductRef = NonNullable<
  CreateVirtualTryOnGenerationActionInput["productRef"]
>;

function isVirtualTryOnProductId(id: string): id is ProductRef {
  return (VIRTUAL_TRY_ON_PRODUCT_IDS as readonly string[]).includes(id);
}

/** Client payload for POST /api/virtual-try-on/generations (multipart). */
export type VirtualTryOnCreateClientInput =
  CreateVirtualTryOnGenerationActionInput;

export function buildVirtualTryOnGenerationInput(input: {
  personPhoto: UploadedModel | null;
  selectedProductId: string | null;
  uploadedProduct: UploadedGlasses | null;
  projectName: string;
  projectId: string | null;
  generationNote: string;
}): VirtualTryOnCreateClientInput | null {
  if (!input.personPhoto) {
    return null;
  }

  let product: Pick<
    VirtualTryOnCreateClientInput,
    "productSource" | "productRef" | "productFile"
  >;

  if (input.uploadedProduct) {
    product = {
      productSource: "upload",
      productFile: input.uploadedProduct.file,
    };
  } else if (
    input.selectedProductId &&
    isVirtualTryOnProductId(input.selectedProductId)
  ) {
    product = { productSource: "preset", productRef: input.selectedProductId };
  } else {
    return null;
  }

  const note = input.generationNote.trim();

  return {
    modelSource: "upload",
    modelFile: input.personPhoto.file,
    ...product,
    projectName: input.projectName.trim() || VIRTUAL_TRY_ON_SESSION_TITLE,
    ...(note ? { generationNote: note } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };
}

export function virtualTryOnCreateInputToFormData(
  input: VirtualTryOnCreateClientInput,
): FormData {
  const form = new FormData();
  form.set("modelSource", input.modelSource);
  form.set("productSource", input.productSource);
  form.set("projectName", input.projectName);

  if (input.modelRef) {
    form.set("modelRef", input.modelRef);
  }
  if (input.modelFile) {
    form.append("modelFile", input.modelFile);
  }
  if (input.productRef) {
    form.set("productRef", input.productRef);
  }
  if (input.productFile) {
    form.append("productFile", input.productFile);
  }
  if (input.projectId) {
    form.set("projectId", input.projectId);
  }
  if (input.generationNote) {
    form.set("generationNote", input.generationNote);
  }

  return form;
}
