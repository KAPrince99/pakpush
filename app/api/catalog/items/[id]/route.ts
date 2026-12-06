import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError } from "@/lib/api/route-error";
import {
  catalogItemIdSchema,
  catalogItemNameSchema,
  catalogItemTypeSchema,
} from "@/schemas/catalog/catalog-item.schema";
import { imageUploadSchema } from "@/schemas/uploads/image-upload.schema";
import { createUiActor } from "@/services/actors";
import {
  deleteCatalogItemForActor,
  getCatalogItemForActor,
  updateCatalogItemForActor,
} from "@/services/catalog";
import { uploadCatalogItemImage } from "@/services/storage";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

function readRequiredString(form: FormData, key: string): string {
  const value = form.get(key);
  if (value == null || value === "") {
    throw AppError.validation(`${key} is required.`);
  }
  if (typeof value !== "string") {
    throw AppError.validation(`${key} must be text.`);
  }
  return value;
}

async function parseUpdateBody(
  request: NextRequest,
  userId: string,
  itemId: string,
): Promise<{
  id: string;
  name: string;
  type: ReturnType<typeof catalogItemTypeSchema.parse>;
  imageUrl?: string;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const name = catalogItemNameSchema.parse(readRequiredString(form, "name"));
    const type = catalogItemTypeSchema.parse(readRequiredString(form, "type"));
    const fileEntry = form.get("file");
    const imageUrlEntry = form.get("imageUrl");

    if (fileEntry instanceof File && fileEntry.size > 0) {
      if (typeof imageUrlEntry === "string" && imageUrlEntry.trim()) {
        throw AppError.validation("Send file or imageUrl, not both.");
      }
      const file = imageUploadSchema.parse(fileEntry);
      const buffer = Buffer.from(await file.arrayBuffer());
      const { publicUrl } = await uploadCatalogItemImage(
        userId,
        itemId,
        buffer,
        { contentType: file.type || "image/jpeg" },
      );
      return { id: itemId, name, type, imageUrl: publicUrl };
    }

    if (typeof imageUrlEntry === "string" && imageUrlEntry.trim()) {
      return {
        id: itemId,
        name,
        type,
        imageUrl: imageUrlEntry.trim(),
      };
    }

    return { id: itemId, name, type };
  }

  if (contentType.includes("application/json")) {
    const body = (await request.json()) as {
      name?: unknown;
      type?: unknown;
      imageUrl?: unknown;
    };
    const name = catalogItemNameSchema.parse(body.name);
    const type = catalogItemTypeSchema.parse(body.type);
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : undefined;
    return { id: itemId, name, type, imageUrl };
  }

  throw AppError.validation(
    "Update catalog item expects multipart/form-data or application/json.",
  );
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const itemId = catalogItemIdSchema.parse(id);
    const data = await getCatalogItemForActor(createUiActor(user.id), itemId);
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "catalog.items.get");
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const itemId = catalogItemIdSchema.parse(id);
    const input = await parseUpdateBody(request, user.id, itemId);
    const data = await updateCatalogItemForActor(createUiActor(user.id), input);
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "catalog.items.update");
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const itemId = catalogItemIdSchema.parse(id);
    await deleteCatalogItemForActor(createUiActor(user.id), itemId);
    return NextResponse.json({ data: { id: itemId } });
  } catch (error) {
    return jsonRouteError(error, "catalog.items.delete");
  }
}
