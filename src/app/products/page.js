"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import ProductCard from "@/components/ProductCard";

/**
 * Inner client component that reads `?q=` and `?category=` from the URL,
 * loads products + store names from Supabase, and renders search/filters.
 */
function ProductsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") || "";
  const urlCategory = searchParams.get("category") || "";

  // Local input state keeps typing fast and responsive
  const [searchInput, setSearchInput] = useState(urlQ);

  // Loaded data state
  const [products, setProducts] = useState([]);
  const [storeMap, setStoreMap] = useState({});
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  // Build URL helper keeping both q and category params clean
  const buildProductsUrl = useCallback((nextQ, nextCategory) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) {
      params.set("q", nextQ.trim());
    }
    if (nextCategory) {
      params.set("category", nextCategory);
    }
    const queryString = params.toString();
    return queryString ? `/products?${queryString}` : "/products";
  }, []);

  // Load all products and store names once on mount
  const loadProducts = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    try {
      const [productsRes, storesRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, store_id, name, price, category, image_url")
          .order("id", { ascending: false }),
        supabase.from("stores").select("id, name, slug"),
      ]);

      if (productsRes.error) {
        setErrorMessage(
          productsRes.error.message || "Could not load products."
        );
        setLoading(false);
        return;
      }

      const lookup = {};
      if (storesRes.data) {
        for (const store of storesRes.data) {
          lookup[store.id] = store;
        }
      }

      setProducts(productsRes.data || []);
      setStoreMap(lookup);
      setErrorMessage("");
    } catch {
      setErrorMessage("Could not load products right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Keep `?q=` synced in the URL shortly after the user types
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== urlQ) {
        router.replace(buildProductsUrl(searchInput, urlCategory), {
          scroll: false,
        });
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, urlQ, urlCategory, router, buildProductsUrl]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    router.replace(buildProductsUrl(searchInput, urlCategory), {
      scroll: false,
    });
  }

  function handleCategoryClick(categoryValue) {
    const nextCategory = categoryValue === urlCategory ? "" : categoryValue;
    router.replace(buildProductsUrl(searchInput, nextCategory), {
      scroll: false,
    });
  }

  function handleClearFilters() {
    setSearchInput("");
    router.replace("/products", { scroll: false });
  }

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadProducts();
  }

  // Filter products client-side by name and selected category
  const filteredProducts = useMemo(() => {
    const query = searchInput.trim().toLowerCase();

    return products.filter((product) => {
      const matchesName =
        !query || (product.name || "").toLowerCase().includes(query);
      const matchesCategory =
        !urlCategory || product.category === urlCategory;
      return matchesName && matchesCategory;
    });
  }, [products, searchInput, urlCategory]);

  const hasActiveFilters = Boolean(searchInput.trim() || urlCategory);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-plum-900">
          Explore Products
        </h1>
        <p className="text-sm text-plum-700 sm:text-base">
          Browse handmade items, home-baked treats, tailoring, and jewellery
          from local women entrepreneurs.
        </p>
      </div>

      {/* Search Bar & Category Chips */}
      <div className="mt-6 space-y-4 rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <label htmlFor="products-search" className="sr-only">
            Search products by name
          </label>
          <input
            id="products-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by product name..."
            className="w-full flex-1 rounded-xl border border-plum-200 px-4 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum-700 sm:flex-none"
            >
              Search
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl border border-plum-200 px-4 py-2.5 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-50"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              router.replace(buildProductsUrl(searchInput, ""), {
                scroll: false,
              })
            }
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !urlCategory
                ? "bg-plum-800 text-white shadow-xs"
                : "border border-plum-200 bg-plum-50/60 text-plum-800 hover:bg-plum-100"
            }`}
          >
            All Categories
          </button>

          {CATEGORIES.map((category) => {
            const isActive = urlCategory === category.value;
            return (
              <button
                key={category.value}
                type="button"
                onClick={() => handleCategoryClick(category.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-coral-500 text-white shadow-xs"
                    : "border border-plum-200 bg-white text-plum-800 hover:bg-plum-50"
                }`}
              >
                <span aria-hidden="true">{category.emoji}</span>
                <span>{category.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results count */}
      {!loading && !errorMessage && (
        <div className="mt-6 flex items-center justify-between text-sm text-plum-700">
          <p>
            Showing{" "}
            <span className="font-semibold text-plum-900">
              {filteredProducts.length}
            </span>{" "}
            {filteredProducts.length === 1 ? "product" : "products"}
          </p>
        </div>
      )}

      {/* Loading skeleton grid */}
      {loading && (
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
      )}

      {/* Error state */}
      {!loading && errorMessage && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <p className="text-sm font-medium text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 rounded-xl bg-plum-800 px-5 py-2 text-sm font-semibold text-white hover:bg-plum-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty / "No products found" state */}
      {!loading && !errorMessage && filteredProducts.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-plum-200 bg-white p-12 text-center shadow-xs">
          <p className="text-3xl" aria-hidden="true">
            🔍
          </p>
          <h2 className="mt-3 text-lg font-bold text-plum-900">
            No products found
          </h2>
          <p className="mt-1.5 text-sm text-plum-700">
            {hasActiveFilters
              ? "Try a different search keyword or clear your category filter."
              : "No products have been listed yet. Check back soon!"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Responsive Product Grid */}
      {!loading && !errorMessage && filteredProducts.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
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
  );
}

/**
 * Fallback skeleton shown while Suspense resolves useSearchParams.
 */
function ProductsFallback() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="h-8 w-48 animate-pulse rounded bg-plum-100" />
      <div className="mt-6 h-28 w-full animate-pulse rounded-2xl bg-white shadow-sm" />
    </section>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsFallback />}>
      <ProductsCatalog />
    </Suspense>
  );
}
