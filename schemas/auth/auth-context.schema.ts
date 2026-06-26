import { z } from "zod";

export const authContextSchema = z.object({
  userId: z.string().min(1),
  sessionId: z.string().nullable(),
});

export type AuthContextInput = z.infer<typeof authContextSchema>;
