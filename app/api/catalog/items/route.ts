import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import {
  catalogItemNameSchema,
  catalogItemTypeSchema,
} from "@/schemas/catalog/catalog-item.schema";
import { imageUploadSchema } from "@/schemas/uploads/image-upload.schema";
import { createUiActor } from "@/services/actors";
import {
  createCatalogItemForActor,
  listCatalogItemsForActor,
} from "@/services/catalog";
import { uploadCatalogItemImage } from "@/services/storage";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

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

async function parseCreateBody(
  request: NextRequest,
  userId: string,
): Promise<{
  id?: string;
  name: string;
  type: ReturnType<typeof catalogItemTypeSchema.parse>;
  imageUrl: string;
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
      const itemId = randomUUID();
      const buffer = Buffer.from(await file.arrayBuffer());
      const { publicUrl } = await uploadCatalogItemImage(userId, itemId, buffer, {
        contentType: file.type || "image/jpeg",
      });
      return { id: itemId, name, type, imageUrl: publicUrl };
    }

    if (typeof imageUrlEntry === "string" && imageUrlEntry.trim()) {
      return {
        name,
        type,
        imageUrl: imageUrlEntry.trim(),
      };
    }

    throw AppError.validation("A catalog image is required.");
  }

  if (contentType.includes("application/json")) {
    const body = (await request.json()) as {
      name?: unknown;
      type?: unknown;
      imageUrl?: unknown;
      id?: unknown;
    };
    const name = catalogItemNameSchema.parse(body.name);
    const type = catalogItemTypeSchema.parse(body.type);
    if (typeof body.imageUrl !== "string" || !body.imageUrl.trim()) {
      throw AppError.validation("imageUrl is required.");
    }
    return {
      id: typeof body.id === "string" ? body.id : undefined,
      name,
      type,
      imageUrl: body.imageUrl.trim(),
    };
  }

  throw AppError.validation(
    "Create catalog item expects multipart/form-data or application/json.",
  );
}

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const data = await listCatalogItemsForActor(createUiActor(user.id));
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "catalog.items.list");
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const input = await parseCreateBody(request, user.id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await createCatalogItemForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "catalog.items.create");
  }
}
