import type { Database } from "@/types/database";

export type UserModel = Database["public"]["Tables"]["user_models"]["Row"];
export type UserModelInsert =
  Database["public"]["Tables"]["user_models"]["Insert"];
