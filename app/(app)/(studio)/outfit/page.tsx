import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";

export default function OutfitRedirectPage() {
  redirect(APP_ROUTES.imageReference);
}
