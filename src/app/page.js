"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, getCategoryInfo } from "@/lib/categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import ProductCard from "@/components/ProductCard";

/**
 * Public Home Page (/)
 * Fetches fresh arrivals and featured stores on the client so it stays
 * compatible with Next.js Cache Components.
 */
export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  // Marketplace data state
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [storeMap, setStoreMap] = useState({});
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  const loadMarketplace = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    try {
      // Fetch latest 8 products and latest 6 stores in parallel
      const [productsRes, storesRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, store_id, name, price, category, image_url")
          .order("id", { ascending: false })
          .limit(8),
        supabase
          .from("stores")
          .select("id, name, slug, category, address")
          .order("id", { ascending: false })
          .limit(6),
      ]);

      if (productsRes.error || storesRes.error) {
        setErrorMessage(
          productsRes.error?.message ||
            storesRes.error?.message ||
            "Could not load marketplace items right now."
        );
        setLoading(false);
        return;
      }

      const loadedProducts = productsRes.data || [];
      const loadedStores = storesRes.data || [];

      // Build a lookup map of storeId -> store object for product cards
      const lookup = {};
      for (const store of loadedStores) {
        lookup[store.id] = store;
      }

      // Fetch names for any product stores not in the 6 featured stores
      const missingStoreIds = [
        ...new Set(
          loadedProducts
            .map((p) => p.store_id)
            .filter((id) => id && !lookup[id])
        ),
      ];

      if (missingStoreIds.length > 0) {
        const { data: extraStores } = await supabase
          .from("stores")
          .select("id, name, slug")
          .in("id", missingStoreIds);

        if (extraStores) {
          for (const store of extraStores) {
            lookup[store.id] = store;
          }
        }
      }

      setProducts(loadedProducts);
      setStores(loadedStores);
      setStoreMap(lookup);
      setErrorMessage("");
    } catch {
      setErrorMessage("Could not load marketplace items right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  }

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadMarketplace();
  }

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-plum-900 via-plum-800 to-plum-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-500/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-coral-200">
              <span aria-hidden="true">✨</span> Women-Led Local Marketplace
            </span>

            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Discover Handmade Treasures from Local Women Makers
            </h1>

            <p className="mt-4 text-base leading-relaxed text-plum-100 sm:text-lg">
              Shop fresh home-baked cakes, custom tailoring, handcrafted decor,
              and artisan jewellery crafted with care in your community.
            </p>

            {/* Hero search bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col gap-2.5 sm:flex-row"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search products
              </label>
              <input
                id="hero-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search cakes, silk kurtis, handmade earrings..."
                className="w-full flex-1 rounded-xl border border-white/20 bg-white px-4 py-3 text-sm text-plum-950 placeholder:text-plum-600/70 shadow-sm outline-none focus:ring-2 focus:ring-coral-400"
              />
              <button
                type="submit"
                className="rounded-xl bg-coral-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
              >
                Search
              </button>
            </form>

            {/* Two Hero CTAs */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-plum-900 shadow-sm transition-colors hover:bg-coral-50"
              >
                Browse products
              </Link>
              <Link
                href="/register"
                className="rounded-xl border border-coral-300/60 bg-plum-800/40 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum-700"
              >
                Start selling
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Tiles Row */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-plum-900">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              Explore talents across food, fashion, and handmade crafts.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((category) => (
            <Link
              key={category.value}
              href={`/products?category=${category.value}`}
              className="group flex flex-col items-center justify-center rounded-2xl border border-plum-100 bg-white p-5 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-coral-200 hover:bg-coral-50/40 hover:shadow-md"
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-plum-50 text-2xl transition-transform group-hover:scale-110"
                aria-hidden="true"
              >
                {category.emoji}
              </span>
              <span className="mt-3 text-sm font-semibold text-plum-900">
                {category.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Friendly error notice if Supabase fails */}
      {errorMessage && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-3 rounded-xl bg-plum-800 px-4 py-2 text-xs font-semibold text-white hover:bg-plum-700"
            >
              Try Again
            </button>
          </div>
        </section>
      )}

      {/* 3. Fresh Arrivals (Latest 8 Products) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-plum-900">Fresh Arrivals</h2>
            <p className="mt-1 text-sm text-plum-700">
              The newest creations listed by HerMarket sellers.
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-coral-600 hover:underline"
          >
            View all products &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-plum-100 bg-white shadow-sm"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-plum-100/70" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-20 animate-pulse rounded bg-coral-100" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-plum-100" />
                  <div className="h-5 w-16 animate-pulse rounded bg-plum-100" />
                </div>
              </div>
            ))}
          </div>
        ) : !errorMessage && products.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center">
            <p className="text-2xl" aria-hidden="true">
              🛍️
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              No products listed yet
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              Be one of the first entrepreneurs to list your handmade creations!
            </p>
            <Link
              href="/register"
              className="mt-4 inline-block rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
            >
              Start selling
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image_url}
                name={product.name}
                price={product.price}
                category={product.category}
                storeName={storeMap[product.store_id]?.name}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Featured Stores (Latest 6 Stores) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <h2 className="text-2xl font-bold text-plum-900">Featured Stores</h2>
          <p className="mt-1 text-sm text-plum-700">
            Meet talented women entrepreneurs running local storefronts.
          </p>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="space-y-3 rounded-2xl border border-plum-100 bg-white p-6 shadow-sm"
              >
                <div className="h-5 w-24 animate-pulse rounded-full bg-coral-100" />
                <div className="h-5 w-2/3 animate-pulse rounded bg-plum-100" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-plum-50" />
              </div>
            ))}
          </div>
        ) : !errorMessage && stores.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center">
            <p className="text-2xl" aria-hidden="true">
              🏪
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              No storefronts yet
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              Featured local maker shops will appear here as soon as sellers
              join.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => {
              const cat = getCategoryInfo(store.category);
              return (
                <Link
                  key={store.id}
                  href={`/store/${store.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-plum-100 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-coral-200 hover:shadow-lg"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-plum-50 px-3 py-1 text-xs font-medium text-plum-800">
                      <span aria-hidden="true">{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-plum-900 group-hover:text-plum-700">
                      {store.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-plum-700">
                      📍 {store.address || "Local neighbourhood"}
                    </p>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-coral-600 transition-transform group-hover:translate-x-0.5">
                    Visit storefront &rarr;
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. How It Works (3 Steps) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl border border-plum-100 bg-white p-6 shadow-sm sm:p-10">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-plum-900 sm:text-3xl">
              How It Works
            </h2>
            <p className="mt-2 text-sm text-plum-700">
              Simple, local, and built to connect makers directly with buyers.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl bg-plum-50/70 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-800 text-sm font-bold text-white">
                1
              </span>
              <h3 className="mt-4 text-base font-bold text-plum-900">
                Browse Local Creations
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
                Search by product or filter by category—bakery, tailoring,
                crafts, jewellery, and clothing.
              </p>
            </div>

            <div className="rounded-2xl bg-coral-50/80 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-500 text-sm font-bold text-white">
                2
              </span>
              <h3 className="mt-4 text-base font-bold text-plum-900">
                Explore Maker Storefronts
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
                Visit each entrepreneur&apos;s personal store page to learn her
                story and browse her full collection.
              </p>
            </div>

            <div className="rounded-2xl bg-plum-50/70 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-800 text-sm font-bold text-white">
                3
              </span>
              <h3 className="mt-4 text-base font-bold text-plum-900">
                Connect &amp; Support Directly
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
                Order custom or ready-made items directly from the seller with
                zero middlemen fees.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Why HerMarket (3 Values) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-plum-900 sm:text-3xl">
            Why HerMarket
          </h2>
          <p className="mt-2 text-sm text-plum-700">
            Every purchase strengthens local families and independent talent.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm">
            <span className="text-3xl" aria-hidden="true">
              🤝
            </span>
            <h3 className="mt-3 text-lg font-bold text-plum-900">
              Support Local Women
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
              Help home-based women entrepreneurs grow steady income and build
              visible neighbourhood brands.
            </p>
          </div>

          <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm">
            <span className="text-3xl" aria-hidden="true">
              💝
            </span>
            <h3 className="mt-3 text-lg font-bold text-plum-900">
              Handmade with Love
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
              Discover fresh, small-batch baked goods, bespoke stitching, and
              thoughtful handcrafted pieces.
            </p>
          </div>

          <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm">
            <span className="text-3xl" aria-hidden="true">
              💬
            </span>
            <h3 className="mt-3 text-lg font-bold text-plum-900">
              Direct Contact with Sellers
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-plum-700">
              Talk straight to the maker about custom sizes, flavours, or local
              pickup without middlemen.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Call-to-Action Band */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-plum-800 via-plum-700 to-coral-600 p-8 text-white shadow-md sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Start selling today
            </h2>
            <p className="mt-2 max-w-xl text-sm text-plum-100 sm:text-base">
              Bake from home, stitch custom outfits, or craft jewellery? Launch
              your free HerMarket storefront in minutes.
            </p>
          </div>
          <Link
            href="/register"
            className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-bold text-plum-900 shadow-sm transition-colors hover:bg-coral-50"
          >
            Create Your Store &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
