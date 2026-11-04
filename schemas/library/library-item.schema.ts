import { z } from "zod";
import { LIBRARY_ITEM_KINDS } from "@/features/library/constants";

export const libraryItemKindSchema = z.enum(LIBRARY_ITEM_KINDS);

export const libraryItemIdSchema = z.string().uuid();
