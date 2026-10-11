import { Suspense } from "react";
import { AppsPage } from "@/features/apps";

export default function AppsRoutePage() {
  return (
    <Suspense>
      <AppsPage />
    </Suspense>
  );
}
