import { Suspense } from "react";
import { AppsPage } from "@/features/apps";
import AppsLoading from "./loading";

export default function AppsRoutePage() {
  return (
    <Suspense fallback={<AppsLoading />}>
      <AppsPage />
    </Suspense>
  );
}
