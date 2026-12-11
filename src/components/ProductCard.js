"use client";

import Link from "next/link";
import { getCategoryInfo } from "@/lib/categories";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Reusable marketplace product card.
 * Clicking the card opens `/products/[id]`.
 *
 * Product names and store names stay exactly as entered by the seller;
 * UI labels and categories use t().
 */
export default function ProductCard({
  id,
  image,
  name,
  price,
  category,
  storeName,
  distanceText,
}) {
  const { t } = useLanguage();
  const cat = getCategoryInfo(category);

  const cardContent = (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-plum-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-plum-200 hover:shadow-lg">
      {/* Product image with warm placeholder fallback */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-plum-50 to-coral-50">
        {image ? (
          <img
            src={image}
            alt={name || t("products.untitledProduct")}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-plum-600">
            <span className="text-3xl" aria-hidden="true">
              {cat.emoji}
            </span>
            <span className="text-xs font-medium text-plum-600">
              {t("products.handmadeItem")}
            </span>
          </div>
        )}

        {/* Category badge */}
        <span className="absolute top-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-plum-900 shadow-xs backdrop-blur-xs">
          <span aria-hidden="true">{cat.emoji}</span>
          <span className="truncate">{t(`categories.${cat.value}`)}</span>
        </span>

        {/* Distance badge when nearby mode is active */}
        {distanceText && (
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-plum-900/90 px-2.5 py-1 text-xs font-semibold text-white shadow-xs backdrop-blur-xs">
            <span aria-hidden="true">📍</span>
            <span>{distanceText}</span>
          </span>
        )}
      </div>

      {/* Product details */}
      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-coral-600">
          {storeName || t("products.localMaker")}
        </p>

        <h3 className="mt-1 line-clamp-2 break-words text-base font-semibold text-plum-900 transition-colors group-hover:text-plum-700">
          {name || t("products.untitledProduct")}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="text-lg font-bold text-plum-800">
            ₹{Number(price ?? 0).toLocaleString("en-IN")}
          </p>
          <span className="shrink-0 text-xs font-medium text-plum-600 transition-transform group-hover:translate-x-0.5 group-hover:text-coral-600">
            {t("products.viewArrow")} &rarr;
          </span>
        </div>
      </div>
    </article>
  );

  if (id) {
    return (
      <Link href={`/products/${id}`} className="block h-full">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
