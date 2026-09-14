import { z } from "zod";

export const applyCvIdSchema = z.string().uuid();
