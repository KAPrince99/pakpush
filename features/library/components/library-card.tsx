import Image from "next/image";
import Link from "next/link";
import { APP_ROUTES } from "@/features/auth/constants";
import {
  formatGenerationDate,
  getCampaignProductName,
  getGenerationModelName,
  getGenerationProductName,
} from "@/features/library/utils";
import type { LibraryItem } from "@/features/library/types";

type LibraryCardProps = {
  item: LibraryItem;
};

export function LibraryCard({ item }: LibraryCardProps) {
  const createdAt = formatGenerationDate(item.created_at);
  const href = `${APP_ROUTES.library}/${item.kind}/${item.id}`;

  if (item.kind === "model") {
    return (
      <Link
        href={href}
        aria-label="View studio model portrait"
        className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition-all hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
      >
        <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
          <Image
            src={item.output_url}
            alt="Studio model portrait"
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-col gap-0.5 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Studio portrait
          </p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            Model Generation
            {createdAt ? ` \u00b7 ${createdAt}` : ""}
          </p>
        </div>
      </Link>
    );
  }

  if (item.kind === "reference") {
    const productName = getGenerationProductName(item.generation);
    const modelName = getGenerationModelName(item.generation);

    return (
      <Link
        href={href}
        aria-label={`View ${productName} reference shot`}
        className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition-all hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
      >
        <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
          <Image
            src={item.output_url}
            alt={`${productName} reference shot`}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-col gap-0.5 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {productName}
          </p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            Reference · {modelName}
            {createdAt ? ` \u00b7 ${createdAt}` : ""}
          </p>
        </div>
      </Link>
    );
  }

  if (item.kind === "campaign") {
    const productName = getCampaignProductName(item.generation);

    return (
      <Link
        href={href}
        aria-label={`View ${productName} campaign shot`}
        className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition-all hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
      >
        <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
          <Image
            src={item.output_url}
            alt={`${productName} campaign shot`}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-col gap-0.5 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {productName}
          </p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            Glasses Campaign
            {createdAt ? ` \u00b7 ${createdAt}` : ""}
          </p>
        </div>
      </Link>
    );
  }

  const productName = getGenerationProductName(item.generation);
  const modelName = getGenerationModelName(item.generation);

  return (
    <Link
      href={href}
      aria-label={`View ${productName} try-on`}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left transition-all hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
    >
      <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={item.output_url}
          alt={`${productName} try-on`}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col gap-0.5 border-t border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {productName}
        </p>
        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
          {modelName}
          {createdAt ? ` \u00b7 ${createdAt}` : ""}
        </p>
      </div>
    </Link>
  );
}
