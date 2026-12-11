"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, getCategoryInfo } from "@/lib/categories";
import { formatDistance, haversineKm } from "@/lib/geo";
import { useLocation } from "@/context/LocationContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import ProductCard from "@/components/ProductCard";

/**
 * Public Home Page (/)
 * Shows "Near <label>" sections (category counts, "Fresh near you", "Stores near you")
 * when a location is saved, or general Fresh Arrivals / Featured Stores otherwise.
 */
export default function HomePage() {
  const router = useRouter();
  const { location, radiusKm, openGate } = useLocation();
  const [searchTerm, setSearchTerm] = useState("");

  // Marketplace data state
  const [allProducts, setAllProducts] = useState([]);
  const [allStores, setAllStores] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  const loadMarketplace = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    try {
      const [productsRes, storesRes] = await Promise.all([
        supabase
          .from("products")
          .select(
            "id, store_id, name, price, category, image_url, stores(id, name, slug, latitude, longitude, address)"
          )
          .order("id", { ascending: false }),
        supabase
          .from("stores")
          .select("id, name, slug, category, address, latitude, longitude")
          .order("id", { ascending: false }),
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

      setAllProducts(productsRes.data || []);
      setAllStores(storesRes.data || []);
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

  // Compute nearby products, category counts, and nearby stores when a location is saved
  const {
    displayedProducts,
    displayedStores,
    nearbyCountByCategory,
  } = useMemo(() => {
    if (!location) {
      return {
        displayedProducts: allProducts.slice(0, 8).map((p) => ({
          ...p,
          _distanceKm: null,
        })),
        displayedStores: allStores.slice(0, 6).map((s) => ({
          ...s,
          _distanceKm: null,
        })),
        nearbyCountByCategory: null,
      };
    }

    // 1. Products within radiusKm sorted nearest first
    const nearbyProducts = allProducts
      .map((product) => {
        const store = product.stores;
        const dist = haversineKm(
          location.lat,
          location.lng,
          store?.latitude,
          store?.longitude
        );
        return { ...product, _distanceKm: dist };
      })
      .filter(
        (item) => item._distanceKm !== null && item._distanceKm <= radiusKm
      )
      .sort((a, b) => a._distanceKm - b._distanceKm);

    // Count nearby products per category for the category tiles
    const counts = {};
    for (const cat of CATEGORIES) {
      counts[cat.value] = 0;
    }
    for (const item of nearbyProducts) {
      const key = item.category || "other";
      counts[key] = (counts[key] || 0) + 1;
    }

    // 2. Stores within radiusKm sorted nearest first
    const nearbyStores = allStores
      .map((store) => {
        const dist = haversineKm(
          location.lat,
          location.lng,
          store.latitude,
          store.longitude
        );
        return { ...store, _distanceKm: dist };
      })
      .filter(
        (item) => item._distanceKm !== null && item._distanceKm <= radiusKm
      )
      .sort((a, b) => a._distanceKm - b._distanceKm);

    return {
      displayedProducts: nearbyProducts.slice(0, 8),
      displayedStores: nearbyStores.slice(0, 6),
      nearbyCountByCategory: counts,
    };
  }, [allProducts, allStores, location, radiusKm]);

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

            {/* Hero CTAs */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-plum-900 shadow-sm transition-colors hover:bg-coral-50"
              >
                Browse products
              </Link>
              <Link
                href="/products?near=1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
              >
                <span aria-hidden="true">📍</span>
                <span>Find products near me</span>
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

      {/* 2. Category Tiles Row (with nearby counts when location is set) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-plum-900">
              {location ? `Near ${location.label}` : "Shop by Category"}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {location
                ? `Explore categories within ${radiusKm} km of ${location.label}.`
                : "Explore talents across food, fashion, and handmade crafts."}
            </p>
          </div>

          {location && (
            <button
              type="button"
              onClick={() => openGate("change")}
              className="rounded-xl border border-plum-200 bg-white px-3.5 py-2 text-xs font-semibold text-plum-800 shadow-xs transition-colors hover:bg-plum-50"
            >
              Change location
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((category) => {
            const count = nearbyCountByCategory
              ? nearbyCountByCategory[category.value] ?? 0
              : null;

            return (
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
                {count !== null && (
                  <span className="mt-1 rounded-full bg-coral-50 px-2.5 py-0.5 text-[11px] font-semibold text-coral-600">
                    {loading ? "..." : `${count} nearby`}
                  </span>
                )}
              </Link>
            );
          })}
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

      {/* 3. Fresh Near You / Fresh Arrivals (up to 8 products) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-plum-900">
              {location ? "Fresh near you" : "Fresh Arrivals"}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {location
                ? `Closest creations within ${radiusKm} km of ${location.label}.`
                : "The newest creations listed by HerMarket sellers."}
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-coral-600 hover:underline"
          >
            {location ? "View all nearby" : "View all products"} &rarr;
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
        ) : !errorMessage && displayedProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center">
            <p className="text-2xl" aria-hidden="true">
              🛍️
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {location
                ? `No products within ${radiusKm} km of ${location.label} yet`
                : "No products listed yet"}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {location
                ? "You can browse all areas or pick a different locality."
                : "Be one of the first entrepreneurs to list your handmade creations!"}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {location ? (
                <>
                  <Link
                    href="/products?all=1"
                    className="rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
                  >
                    Browse all products
                  </Link>
                  <button
                    type="button"
                    onClick={() => openGate("change")}
                    className="rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-semibold text-plum-800 hover:bg-plum-50"
                  >
                    Change location
                  </button>
                </>
              ) : (
                <Link
                  href="/register"
                  className="inline-block rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
                >
                  Start selling
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image_url}
                name={product.name}
                price={product.price}
                category={product.category}
                storeName={product.stores?.name}
                distanceText={
                  location && product._distanceKm !== null
                    ? formatDistance(product._distanceKm)
                    : ""
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Stores Near You / Featured Stores (up to 6 stores) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <h2 className="text-2xl font-bold text-plum-900">
            {location ? "Stores near you" : "Featured Stores"}
          </h2>
          <p className="mt-1 text-sm text-plum-700">
            {location
              ? `Women-led home businesses within ${radiusKm} km of ${location.label}.`
              : "Meet talented women entrepreneurs running local storefronts."}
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
        ) : !errorMessage && displayedStores.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center">
            <p className="text-2xl" aria-hidden="true">
              🏪
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {location
                ? `No storefronts within ${radiusKm} km of ${location.label} yet`
                : "No storefronts yet"}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {location
                ? "Try another area or be the first seller to open a shop here!"
                : "Featured local maker shops will appear here as soon as sellers join."}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayedStores.map((store) => {
              const cat = getCategoryInfo(store.category);
              const distText =
                location && store._distanceKm !== null
                  ? formatDistance(store._distanceKm)
                  : "";

              return (
                <Link
                  key={store.id}
                  href={`/store/${store.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-plum-100 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-coral-200 hover:shadow-lg"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-plum-50 px-3 py-1 text-xs font-medium text-plum-800">
                        <span aria-hidden="true">{cat.emoji}</span>
                        <span>{cat.label}</span>
                      </span>

                      {distText && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-coral-50 px-2.5 py-1 text-xs font-semibold text-coral-600">
                          📍 {distText}
                        </span>
                      )}
                    </div>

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
