import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";

export default function ApplyAiRoutePage() {
  redirect(APP_ROUTES.applyAiProfile);
}
