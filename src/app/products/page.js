"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import {
  formatDistance,
  getCurrentPosition,
  haversineKm,
  reverseGeocodeLabel,
} from "@/lib/geo";
import { useLocation } from "@/context/LocationContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import ProductCard from "@/components/ProductCard";

const SESSION_POS_KEY = "hermarket_user_position";

function readSavedSessionPos() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.lat === "number" &&
      typeof parsed?.lng === "number"
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function saveSessionPos(pos) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_POS_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Inner client component that reads `?q=`, `?category=`, `?near=1`, and `?all=1`,
 * defaults to nearby mode when a location is saved in LocationContext,
 * and allows toggling "Show all areas".
 */
function ProductsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    location,
    radiusKm: contextRadiusKm,
    setLocation,
    clearLocation,
    openGate,
  } = useLocation();

  const urlQ = searchParams.get("q") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlNear = searchParams.get("near") === "1";
  const urlAll = searchParams.get("all") === "1";

  // Search input state
  const [searchInput, setSearchInput] = useState(urlQ);

  // Loaded products state
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  // Nearby mode & "Show all areas" toggle state
  const [showAllAreas, setShowAllAreas] = useState(urlAll);
  const [gpsPos, setGpsPos] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState(
    String(contextRadiusKm || 25)
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  // Active reference coordinates come from saved LocationContext (unless "Show all areas")
  // or temporary GPS fallback when the user skipped the gate and clicked "Near me".
  const activeCenter = useMemo(() => {
    if (showAllAreas) return null;
    if (location) return location;
    if (gpsActive && gpsPos) return gpsPos;
    return null;
  }, [showAllAreas, location, gpsActive, gpsPos]);

  const isNearbyMode = Boolean(activeCenter);

  // Build URL helper keeping query params clean
  const buildProductsUrl = useCallback(
    (nextQ, nextCategory, { near = false, all = false } = {}) => {
      const params = new URLSearchParams();
      if (nextQ.trim()) {
        params.set("q", nextQ.trim());
      }
      if (nextCategory) {
        params.set("category", nextCategory);
      }
      if (near) {
        params.set("near", "1");
      }
      if (all) {
        params.set("all", "1");
      }
      const queryString = params.toString();
      return queryString ? `/products?${queryString}` : "/products";
    },
    []
  );

  // Load products along with store info and coordinates
  const loadProducts = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    try {
      const { data, error } = await supabase
        .from("products")
        .select("*, stores(name, slug, latitude, longitude, address, phone)")
        .order("id", { ascending: false });

      if (error) {
        setErrorMessage(error.message || "Could not load products.");
        setLoading(false);
        return;
      }

      setProducts(data || []);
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

  // Support /products?near=1 when no LocationContext area is saved yet
  useEffect(() => {
    if (!urlNear || location || showAllAreas) return;
    let cancelled = false;

    async function activateGpsFromUrl() {
      const saved = readSavedSessionPos();
      if (saved) {
        await Promise.resolve();
        if (cancelled) return;
        setGpsPos(saved);
        setGpsActive(true);
        setLocationError("");
        return;
      }

      try {
        const pos = await getCurrentPosition();
        if (cancelled) return;
        saveSessionPos(pos);
        setGpsPos(pos);
        setGpsActive(true);
        setLocationError("");
      } catch (err) {
        if (cancelled) return;
        setLocationError(
          err?.message || "Could not access your current location."
        );
      }
    }

    activateGpsFromUrl();

    return () => {
      cancelled = true;
    };
  }, [urlNear, location, showAllAreas]);

  // Keep `?q=` synced in the URL shortly after the user types
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== urlQ) {
        router.replace(
          buildProductsUrl(searchInput, urlCategory, {
            near: gpsActive && !location,
            all: showAllAreas,
          }),
          { scroll: false }
        );
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    searchInput,
    urlQ,
    urlCategory,
    gpsActive,
    location,
    showAllAreas,
    router,
    buildProductsUrl,
  ]);

  async function handleUseMyCurrentLocation() {
    setLocationError("");
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      const coords = {
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
      };
      const label = await reverseGeocodeLabel(coords.lat, coords.lng);
      saveSessionPos(coords);
      setLocation({ ...coords, label });
      setGpsPos(coords);
      setGpsActive(false);
      setShowAllAreas(false);
      router.replace(buildProductsUrl(searchInput, urlCategory), {
        scroll: false,
      });
    } catch (err) {
      setLocationError(
        err?.message || "Could not access your current location."
      );
    } finally {
      setLocating(false);
    }
  }

  function handleClearSavedLocation() {
    clearLocation();
    setGpsActive(false);
    setShowAllAreas(false);
    setLocationError("");
    router.replace(buildProductsUrl(searchInput, urlCategory), {
      scroll: false,
    });
  }

  async function requestBrowserLocation() {
    await handleUseMyCurrentLocation();
  }

  function handleToggleAllAreas() {
    const nextAll = !showAllAreas;
    setShowAllAreas(nextAll);
    setLocationError("");
    router.replace(
      buildProductsUrl(searchInput, urlCategory, { all: nextAll }),
      { scroll: false }
    );
  }

  async function handleNearMeToggle() {
    // If a saved location exists, toggling turns nearby mode back on/off
    if (location) {
      handleToggleAllAreas();
      return;
    }

    if (gpsActive) {
      setGpsActive(false);
      setLocationError("");
      router.replace(buildProductsUrl(searchInput, urlCategory), {
        scroll: false,
      });
      return;
    }

    const saved = readSavedSessionPos();
    if (saved) {
      setGpsPos(saved);
      setGpsActive(true);
      setLocationError("");
      router.replace(
        buildProductsUrl(searchInput, urlCategory, { near: true }),
        { scroll: false }
      );
      return;
    }

    await requestBrowserLocation();
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    router.replace(
      buildProductsUrl(searchInput, urlCategory, {
        near: gpsActive && !location,
        all: showAllAreas,
      }),
      { scroll: false }
    );
  }

  function handleCategoryClick(categoryValue) {
    const nextCategory = categoryValue === urlCategory ? "" : categoryValue;
    router.replace(
      buildProductsUrl(searchInput, nextCategory, {
        near: gpsActive && !location,
        all: showAllAreas,
      }),
      { scroll: false }
    );
  }

  function handleClearFilters() {
    setSearchInput("");
    setLocationError("");
    if (!location) {
      setGpsActive(false);
      router.replace("/products", { scroll: false });
    } else {
      router.replace(
        buildProductsUrl("", "", { all: showAllAreas }),
        { scroll: false }
      );
    }
  }

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadProducts();
  }

  // Filter by name & category, then compute distances & sort nearest first when in nearby mode
  const { visibleProducts, hiddenWithoutCoordsCount } = useMemo(() => {
    const query = searchInput.trim().toLowerCase();

    const baseMatches = products.filter((product) => {
      const matchesName =
        !query || (product.name || "").toLowerCase().includes(query);
      const matchesCategory =
        !urlCategory || product.category === urlCategory;
      return matchesName && matchesCategory;
    });

    if (!activeCenter) {
      return {
        visibleProducts: baseMatches.map((p) => ({
          ...p,
          _distanceKm: null,
        })),
        hiddenWithoutCoordsCount: 0,
      };
    }

    const withDistance = baseMatches.map((product) => {
      const store = product.stores;
      const distanceKm = haversineKm(
        activeCenter.lat,
        activeCenter.lng,
        store?.latitude,
        store?.longitude
      );
      return {
        ...product,
        _distanceKm: distanceKm,
      };
    });

    let hiddenCount = 0;
    const radiusLimit =
      selectedRadius === "any" ? null : Number(selectedRadius);

    const filteredByRadius = withDistance.filter((item) => {
      if (radiusLimit === null) {
        return true;
      }
      if (item._distanceKm === null) {
        hiddenCount += 1;
        return false;
      }
      return item._distanceKm <= radiusLimit;
    });

    filteredByRadius.sort((a, b) => {
      if (a._distanceKm === null && b._distanceKm === null) return 0;
      if (a._distanceKm === null) return 1;
      if (b._distanceKm === null) return -1;
      return a._distanceKm - b._distanceKm;
    });

    return {
      visibleProducts: filteredByRadius,
      hiddenWithoutCoordsCount: hiddenCount,
    };
  }, [products, searchInput, urlCategory, activeCenter, selectedRadius]);

  const hasSearchOrCategory = Boolean(searchInput.trim() || urlCategory);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-plum-900">
            {location && !showAllAreas
              ? `Products near ${location.label}`
              : "Explore Products"}
          </h1>
          <p className="mt-1 text-sm text-plum-700 sm:text-base">
            Browse handmade items, home-baked treats, tailoring, and jewellery
            from local women entrepreneurs.
          </p>
        </div>

        {/* Location controls: Use GPS, Change location, Show all areas, Clear location */}
        {location && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleUseMyCurrentLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-coral-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-coral-600 disabled:opacity-60"
            >
              <span aria-hidden="true">🎯</span>
              <span>
                {locating ? "Detecting..." : "Use my current location"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openGate("change")}
              className="rounded-xl border border-plum-200 bg-plum-50 px-3.5 py-2 text-xs font-semibold text-plum-800 transition-colors hover:bg-plum-100"
            >
              Change location
            </button>
            <button
              type="button"
              onClick={handleToggleAllAreas}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                showAllAreas
                  ? "bg-plum-800 text-white shadow-xs hover:bg-plum-700"
                  : "border border-plum-200 bg-white text-plum-800 hover:bg-plum-50"
              }`}
            >
              {showAllAreas
                ? `Show near ${location.label}`
                : "Show all areas"}
            </button>
            <button
              type="button"
              onClick={handleClearSavedLocation}
              className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              Clear location
            </button>
          </div>
        )}
      </div>

      {/* Search Bar, Near Me Controls & Category Chips */}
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
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum-700 sm:flex-none"
            >
              Search
            </button>

            {!location && (
              <button
                type="button"
                onClick={handleNearMeToggle}
                disabled={locating}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors sm:flex-none ${
                  gpsActive
                    ? "bg-coral-500 text-white shadow-xs hover:bg-coral-600"
                    : "border border-plum-200 bg-plum-50 text-plum-800 hover:bg-plum-100"
                } disabled:opacity-60`}
              >
                <span aria-hidden="true">📍</span>
                <span>
                  {locating
                    ? "Locating..."
                    : gpsActive
                      ? "Near me: ON"
                      : "Near me"}
                </span>
              </button>
            )}

            {hasSearchOrCategory && (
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

        {/* Radius selector & location status when nearby mode is active */}
        {isNearbyMode && activeCenter && (
          <div className="flex flex-col gap-3 rounded-xl border border-coral-200 bg-coral-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-plum-900 sm:text-sm">
              <span className="font-semibold text-coral-600">
                📍 Nearest first{" "}
                {location ? `from ${location.label}` : "from your location"}
              </span>
              {!location && (
                <button
                  type="button"
                  onClick={requestBrowserLocation}
                  disabled={locating}
                  className="font-medium text-plum-800 underline hover:text-coral-600"
                >
                  {locating ? "Updating..." : "Update location"}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="radius-select"
                className="text-xs font-semibold text-plum-900"
              >
                Radius:
              </label>
              <select
                id="radius-select"
                value={selectedRadius}
                onChange={(e) => setSelectedRadius(e.target.value)}
                className="rounded-xl border border-plum-200 bg-white px-3 py-1.5 text-xs font-medium text-plum-900 outline-none focus:border-plum-600"
              >
                <option value="any">Any distance</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
              </select>
            </div>
          </div>
        )}

        {/* Friendly location error + Retry button */}
        {locationError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{locationError}</p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={requestBrowserLocation}
                disabled={locating}
                className="rounded-xl bg-plum-800 px-4 py-2 text-xs font-semibold text-white hover:bg-plum-700 disabled:opacity-60"
              >
                {locating ? "Trying..." : "Retry Location"}
              </button>
              <button
                type="button"
                onClick={() => openGate("change")}
                className="rounded-xl border border-plum-200 bg-white px-3.5 py-2 text-xs font-semibold text-plum-800 hover:bg-plum-50"
              >
                Pick area
              </button>
            </div>
          </div>
        )}

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              router.replace(
                buildProductsUrl(searchInput, "", {
                  near: gpsActive && !location,
                  all: showAllAreas,
                }),
                { scroll: false }
              )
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

      {/* Results count & hidden-no-coords note */}
      {!loading && !errorMessage && (
        <div className="mt-6 flex flex-col gap-1 text-sm text-plum-700 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Showing{" "}
            <span className="font-semibold text-plum-900">
              {visibleProducts.length}
            </span>{" "}
            {visibleProducts.length === 1 ? "product" : "products"}
          </p>

          {isNearbyMode &&
            selectedRadius !== "any" &&
            hiddenWithoutCoordsCount > 0 && (
              <p className="text-xs text-plum-600">
                {hiddenWithoutCoordsCount}{" "}
                {hiddenWithoutCoordsCount === 1
                  ? "product from a store with no map coordinates is"
                  : "products from stores with no map coordinates are"}{" "}
                hidden when a distance radius is selected.
              </p>
            )}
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
      {!loading && !errorMessage && visibleProducts.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-plum-200 bg-white p-12 text-center shadow-xs">
          <p className="text-3xl" aria-hidden="true">
            🔍
          </p>
          <h2 className="mt-3 text-lg font-bold text-plum-900">
            No products found
          </h2>
          <p className="mt-1.5 text-sm text-plum-700">
            {isNearbyMode
              ? "Try increasing the distance radius, searching another keyword, or viewing all areas."
              : hasSearchOrCategory
                ? "Try a different search keyword or clear your category filter."
                : "No products have been listed yet. Check back soon!"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasSearchOrCategory && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
              >
                Reset filters
              </button>
            )}
            {location && !showAllAreas && (
              <button
                type="button"
                onClick={handleToggleAllAreas}
                className="rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-semibold text-plum-800 hover:bg-plum-50"
              >
                Show all areas
              </button>
            )}
          </div>
        </div>
      )}

      {/* Responsive Product Grid */}
      {!loading && !errorMessage && visibleProducts.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              image={product.image_url}
              name={product.name}
              price={product.price}
              category={product.category}
              storeName={product.stores?.name}
              distanceText={
                isNearbyMode && product._distanceKm !== null
                  ? formatDistance(product._distanceKm)
                  : ""
              }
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
