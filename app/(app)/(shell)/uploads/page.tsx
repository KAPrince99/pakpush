import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";

export default function UploadsPage() {
  redirect(APP_ROUTES.catalog);
}
