"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getCategoryInfo } from "@/lib/categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import ContactSellerButtons from "@/components/ContactSellerButtons";

/**
 * Inner client component for /products/[id].
 * Uses useParams() (wrapped in Suspense below for Cache Components compatibility).
 */
function ProductDetailContent() {
  const params = useParams();
  const productId = params?.id;

  const [product, setProduct] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  const loadProductDetail = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !productId) {
      return;
    }

    try {
      const { data: productData, error: productError } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId)
        .maybeSingle();

      if (productError) {
        setErrorMessage(
          productError.message || "Could not load this product."
        );
        setLoading(false);
        return;
      }

      if (!productData) {
        setProduct(null);
        setStore(null);
        setErrorMessage("");
        setLoading(false);
        return;
      }

      setProduct(productData);

      // Fetch the seller's store (including phone & address) for contact & store link
      if (productData.store_id) {
        const { data: storeData } = await supabase
          .from("stores")
          .select("id, name, slug, category, address, phone")
          .eq("id", productData.store_id)
          .maybeSingle();

        setStore(storeData || null);
      }

      setErrorMessage("");
    } catch {
      setErrorMessage("Something went wrong while loading this product.");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadProductDetail();
  }, [loadProductDetail]);

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadProductDetail();
  }

  // Loading skeleton
  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-plum-100 bg-white p-6 shadow-sm md:grid-cols-2 md:p-8">
          <div className="aspect-square w-full animate-pulse rounded-2xl bg-plum-100/70" />
          <div className="space-y-4 py-2">
            <div className="h-6 w-28 animate-pulse rounded-full bg-coral-100" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-plum-100" />
            <div className="h-7 w-24 animate-pulse rounded bg-plum-100" />
            <div className="h-24 w-full animate-pulse rounded bg-plum-50" />
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (errorMessage) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <h1 className="text-xl font-bold text-plum-900">
            Unable to Load Product
          </h1>
          <p className="mt-2 text-sm text-red-700">{errorMessage}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-plum-700"
            >
              Try Again
            </button>
            <Link
              href="/products"
              className="rounded-xl border border-plum-200 bg-white px-5 py-2.5 text-sm font-medium text-plum-800 hover:bg-plum-50"
            >
              Back to Products
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Not found state
  if (!product) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center shadow-sm">
          <p className="text-3xl" aria-hidden="true">
            🛍️
          </p>
          <h1 className="mt-3 text-2xl font-bold text-plum-900">
            Product not found
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            This item may have been removed or is no longer listed.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
          >
            Browse all products
          </Link>
        </div>
      </section>
    );
  }

  const cat = getCategoryInfo(product.category);
  const storeCat = store ? getCategoryInfo(store.category) : null;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-plum-700">
        <Link href="/products" className="font-medium hover:text-coral-600">
          Products
        </Link>
        <span className="mx-2 text-plum-300">/</span>
        <span className="font-medium text-plum-900">{product.name}</span>
      </nav>

      {/* Product Detail Card */}
      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-plum-100 bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
        {/* Large Product Image */}
        <div className="aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-br from-plum-50 to-coral-50">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-plum-600">
              <span className="text-5xl" aria-hidden="true">
                {cat.emoji}
              </span>
              <span className="text-sm font-medium">No photo available</span>
            </div>
          )}
        </div>

        {/* Product Details & Seller Contact */}
        <div className="flex flex-col">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-plum-50 px-3 py-1 text-xs font-semibold text-plum-800">
            <span aria-hidden="true">{cat.emoji}</span>
            <span>{cat.label}</span>
          </span>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-plum-900 sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 text-3xl font-bold text-plum-800">
            ₹{Number(product.price ?? 0).toLocaleString("en-IN")}
          </p>

          <div className="mt-6 border-t border-plum-100 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-plum-800 sm:text-base">
              {product.description || "No description provided by the seller."}
            </p>
          </div>

          {/* Seller's Store Card & Direct Contact Buttons */}
          {store && (
            <div className="mt-auto space-y-4 pt-8">
              <div className="rounded-2xl border border-plum-100 bg-plum-50/70 p-4 space-y-4">
                <Link
                  href={`/store/${store.slug}`}
                  className="group flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-coral-600">
                      Sold by
                    </p>
                    <p className="mt-0.5 text-base font-bold text-plum-900 group-hover:text-plum-700">
                      {store.name}
                    </p>
                    <p className="mt-0.5 text-xs text-plum-700">
                      {storeCat?.emoji} {storeCat?.label}
                    </p>
                    {store.address && (
                      <p className="mt-1 text-xs font-medium text-plum-800">
                        📍 {store.address}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 rounded-xl bg-plum-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-coral-500">
                    Visit store &rarr;
                  </span>
                </Link>

                <div className="border-t border-plum-200/70 pt-3">
                  <ContactSellerButtons
                    phone={store.phone}
                    whatsappMessage={`Hi ${store.name}, I'm interested in "${product.name}" (₹${product.price}) on HerMarket!`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ProductDetailFallback() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="h-96 w-full animate-pulse rounded-3xl bg-white shadow-sm" />
    </section>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<ProductDetailFallback />}>
      <ProductDetailContent />
    </Suspense>
  );
}
