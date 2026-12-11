"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocation } from "@/context/LocationContext";
import {
  formatNominatimLabel,
  getCurrentPosition,
  haversineKm,
  reverseGeocodeLabel,
} from "@/lib/geo";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

// Popular Bengaluru neighbourhoods as instant one-tap fallbacks
const POPULAR_AREAS = [
  { label: "Indiranagar, Bengaluru", short: "Indiranagar", lat: 12.9784, lng: 77.6408 },
  { label: "Koramangala, Bengaluru", short: "Koramangala", lat: 12.9352, lng: 77.6245 },
  { label: "Jayanagar, Bengaluru", short: "Jayanagar", lat: 12.9308, lng: 77.5838 },
  { label: "Whitefield, Bengaluru", short: "Whitefield", lat: 12.9698, lng: 77.75 },
  { label: "HSR Layout, Bengaluru", short: "HSR Layout", lat: 12.9121, lng: 77.6446 },
  { label: "Malleshwaram, Bengaluru", short: "Malleshwaram", lat: 13.0031, lng: 77.5643 },
];

function LocationGateContent() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    location,
    radiusKm,
    ready,
    hasSkipped,
    isGateOpen,
    gateMode,
    setLocation,
    clearLocation,
    closeGate,
    skipGate,
  } = useLocation();

  // Never auto-open the gate on auth or dashboard pages;
  // only allow explicit opening via openGate() on public pages or customer dashboard
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isAuthOrDashboard =
    isAuthPage || pathname?.startsWith("/dashboard");
  const isPublicGatePage =
    pathname === "/" ||
    pathname === "/products" ||
    pathname?.startsWith("/products/") ||
    pathname?.startsWith("/store/");

  const shouldShow =
    !isAuthPage &&
    (isGateOpen ||
      (!isAuthOrDashboard && ready && isPublicGatePage && !location && !hasSkipped));

  const isChangeMode = gateMode === "change" || Boolean(location);
  const canDismiss = Boolean(location || hasSkipped || gateMode === "change");

  // Modal step: "choose" | "confirm" | "checking" | "result"
  const [step, setStep] = useState("choose");
  const [pendingLocation, setPendingLocation] = useState(null);
  const [nearbyStoreCount, setNearbyStoreCount] = useState(0);

  // GPS & reverse-geocode state
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState("");

  // Nominatim search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState("");

  const closeTimerRef = useRef(null);

  const resetAndClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setStep("choose");
    setPendingLocation(null);
    setGpsError("");
    setSearchError("");
    setSearchQuery("");
    setSearchResults([]);
    closeGate();
  }, [closeGate]);

  // Clear auto-close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Allow closing with the Escape key whenever the modal is dismissible
  useEffect(() => {
    if (!shouldShow || !canDismiss) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        resetAndClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shouldShow, canDismiss, resetAndClose]);

  // Debounced Nominatim area search (600ms, one request at a time via AbortController)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!shouldShow || trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");

      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(
          trimmed
        )}`;
        const response = await fetch(url, {
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Search service returned an error.");
        }

        const data = await response.json();
        setSearchResults(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setSearchResults([]);
        setSearchError(
          "Could not search areas right now. Please try a popular area below."
        );
      } finally {
        setSearching(false);
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, shouldShow]);

  function handleSkip() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setStep("choose");
    setPendingLocation(null);
    setGpsError("");
    setSearchQuery("");
    setSearchResults([]);
    skipGate();
  }

  function handleClearSavedLocation() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setStep("choose");
    setPendingLocation(null);
    setGpsError("");
    setSearchQuery("");
    setSearchResults([]);
    clearLocation();
  }

  function selectCandidate(candidate) {
    setGpsError("");
    setPendingLocation(candidate);
    setStep("confirm");
  }

  async function handleUseCurrentLocation() {
    setGpsError("");
    setLocating(true);

    try {
      const pos = await getCurrentPosition();
      const label = await reverseGeocodeLabel(pos.lat, pos.lng);

      selectCandidate({
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
        label,
      });
    } catch (err) {
      setGpsError(
        err?.message ||
          "Could not detect your location. Please search your area below."
      );
    } finally {
      setLocating(false);
    }
  }

  async function handleConfirmLocation() {
    if (!pendingLocation) return;

    // Save selected location to context + localStorage
    setLocation(pendingLocation);
    setStep("checking");

    if (!isSupabaseConfigured || !supabase) {
      resetAndClose();
      return;
    }

    try {
      // Service-area check: count stores with coordinates inside radiusKm
      const { data: stores, error } = await supabase
        .from("stores")
        .select("id, latitude, longitude")
        .not("latitude", "is", null)
        .not("longitude", "is", null);

      if (error) {
        resetAndClose();
        return;
      }

      const count = (stores || []).filter((store) => {
        const dist = haversineKm(
          pendingLocation.lat,
          pendingLocation.lng,
          store.latitude,
          store.longitude
        );
        return dist !== null && dist <= radiusKm;
      }).length;

      setNearbyStoreCount(count);
      setStep("result");

      // Automatically close after a brief confirmation when at least 1 store is nearby
      if (count >= 1) {
        closeTimerRef.current = setTimeout(() => {
          resetAndClose();
        }, 1400);
      }
    } catch {
      resetAndClose();
    }
  }

  if (!shouldShow) {
    return null;
  }

  const trimmedQuery = searchQuery.trim();
  const visibleSearchResults = trimmedQuery.length < 2 ? [] : searchResults;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-gate-title"
      onClick={() => {
        if (canDismiss) resetAndClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-plum-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-plum-100 bg-white p-6 shadow-2xl sm:p-8"
      >
        {/* Close (X) button whenever the modal can be dismissed */}
        {canDismiss && (
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close location picker"
            className="absolute top-4 right-4 rounded-xl p-2 text-plum-600 transition-colors hover:bg-plum-50 hover:text-plum-900"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}

        {/* STEP 1: Choose area */}
        {step === "choose" && (
          <div className="space-y-5">
            <div className="pr-8">
              {isChangeMode && location ? (
                <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-plum-200 bg-plum-50 px-3 py-1 text-xs font-semibold text-plum-800">
                  <span aria-hidden="true">📍</span>
                  <span className="truncate">Current: {location.label}</span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-50 px-3 py-1 text-xs font-semibold text-coral-600">
                  <span aria-hidden="true">📍</span> Set your neighbourhood
                </span>
              )}

              <h2
                id="location-gate-title"
                className="mt-3 text-2xl font-bold tracking-tight text-plum-900"
              >
                {isChangeMode
                  ? "Change your location"
                  : "Where should we show products from?"}
              </h2>
              <p className="mt-1 text-sm text-plum-700">
                Find home businesses near you
              </p>
            </div>

            {/* (a) Most prominent action: Use my current location */}
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-coral-500 px-5 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden="true">🎯</span>
              <span>
                {locating
                  ? "Detecting your location..."
                  : "Use my current location"}
              </span>
            </button>

            {gpsError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {gpsError}
              </div>
            )}

            <div className="relative flex items-center py-1">
              <div className="grow border-t border-plum-100" />
              <span className="mx-3 text-xs font-medium uppercase tracking-wide text-plum-500">
                or search area
              </span>
              <div className="grow border-t border-plum-100" />
            </div>

            {/* (b) Search area / locality / pincode */}
            <div>
              <label htmlFor="location-search-input" className="sr-only">
                Search your area, locality or pincode
              </label>
              <input
                id="location-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your area, locality or pincode"
                className="w-full rounded-xl border border-plum-200 px-4 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
              />

              {searching && (
                <p className="mt-2 text-xs text-plum-600">Searching areas...</p>
              )}

              {searchError && (
                <p className="mt-2 text-xs text-red-600">{searchError}</p>
              )}

              {!searching &&
                !searchError &&
                trimmedQuery.length >= 2 &&
                visibleSearchResults.length === 0 && (
                  <p className="mt-2 text-xs text-plum-600">
                    No matching areas found. Try another locality or pick one
                    below.
                  </p>
                )}

              {visibleSearchResults.length > 0 && (
                <ul className="mt-2 max-h-48 divide-y divide-plum-100 overflow-y-auto rounded-xl border border-plum-200 bg-plum-50/40">
                  {visibleSearchResults.map((item) => {
                    const shortLabel = formatNominatimLabel(item, item.name);
                    return (
                      <li key={item.place_id}>
                        <button
                          type="button"
                          onClick={() =>
                            selectCandidate({
                              lat: Number(Number(item.lat).toFixed(6)),
                              lng: Number(Number(item.lon).toFixed(6)),
                              label: shortLabel,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-left transition-colors hover:bg-coral-50"
                        >
                          <p className="text-sm font-semibold text-plum-900">
                            {shortLabel}
                          </p>
                          <p className="line-clamp-1 text-xs text-plum-600">
                            {item.display_name}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* (c) Popular Bengaluru area chips */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
                Popular areas in Bengaluru
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {POPULAR_AREAS.map((area) => (
                  <button
                    key={area.short}
                    type="button"
                    onClick={() =>
                      selectCandidate({
                        lat: area.lat,
                        lng: area.lng,
                        label: area.label,
                      })
                    }
                    className="rounded-full border border-plum-200 bg-plum-50/70 px-3.5 py-1.5 text-xs font-semibold text-plum-800 transition-colors hover:border-coral-300 hover:bg-coral-50 hover:text-coral-600"
                  >
                    {area.short}
                  </button>
                ))}
              </div>
            </div>

            {/* (d) Footer actions: Cancel / Clear location in change mode, or Skip on first visit */}
            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-plum-100 pt-4">
              {isChangeMode ? (
                <>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="rounded-xl border border-plum-200 px-5 py-2 text-xs font-semibold text-plum-800 transition-colors hover:bg-plum-50"
                  >
                    Cancel
                  </button>
                  {location && (
                    <button
                      type="button"
                      onClick={handleClearSavedLocation}
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      Clear location
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-xs font-semibold text-plum-600 underline-offset-2 hover:text-plum-900 hover:underline"
                >
                  Skip, browse everything
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Confirm selected location */}
        {step === "confirm" && pendingLocation && (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-50 text-3xl">
              📍
            </div>
            <div>
              <h2
                id="location-gate-title"
                className="text-xl font-bold text-plum-900 sm:text-2xl"
              >
                Showing products near {pendingLocation.label}
              </h2>
              <p className="mt-1.5 text-sm text-plum-700">
                We&apos;ll show distances and highlight local home businesses
                within {radiusKm} km.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
              {canDismiss && (
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-semibold text-plum-700 transition-colors hover:bg-plum-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep("choose")}
                className="rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-semibold text-plum-800 transition-colors hover:bg-plum-50"
              >
                Change
              </button>
              <button
                type="button"
                onClick={handleConfirmLocation}
                className="rounded-xl bg-plum-800 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-plum-700"
              >
                Confirm
              </button>
            </div>
          </div>
        )}

        {/* STEP 3A: Checking service area */}
        {step === "checking" && (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-plum-100 border-t-coral-500" />
            <h2
              id="location-gate-title"
              className="text-lg font-bold text-plum-900"
            >
              Checking home businesses near {pendingLocation?.label}...
            </h2>
          </div>
        )}

        {/* STEP 3B: Service area check result */}
        {step === "result" && pendingLocation && (
          <div className="space-y-5 py-2 text-center">
            {nearbyStoreCount >= 1 ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-3xl">
                  🎉
                </div>
                <div>
                  <h2
                    id="location-gate-title"
                    className="text-xl font-bold text-plum-900 sm:text-2xl"
                  >
                    Great news! {nearbyStoreCount}{" "}
                    {nearbyStoreCount === 1
                      ? "home business"
                      : "home businesses"}{" "}
                    near {pendingLocation.label}
                  </h2>
                  <p className="mt-1.5 text-sm text-plum-700">
                    Taking you to local creations right away...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="rounded-xl bg-coral-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
                >
                  Start Browsing
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-plum-50 text-3xl">
                  🌱
                </div>
                <div>
                  <h2
                    id="location-gate-title"
                    className="text-xl font-bold text-plum-900 sm:text-2xl"
                  >
                    HerMarket sellers aren&apos;t in {pendingLocation.label} yet
                  </h2>
                  <p className="mt-2 text-sm text-plum-700">
                    No makers have pinned a storefront within {radiusKm} km of
                    this area yet—you can still browse all products across the
                    marketplace.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetAndClose();
                      router.push("/products?all=1");
                    }}
                    className="w-full rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum-700"
                  >
                    Browse all products
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("choose")}
                    className="w-full rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-semibold text-plum-800 transition-colors hover:bg-plum-50"
                  >
                    Try another area
                  </button>
                  <Link
                    href="/register"
                    onClick={resetAndClose}
                    className="w-full rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coral-600"
                  >
                    Become the first seller here
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function LocationGate() {
  return (
    <Suspense fallback={null}>
      <LocationGateContent />
    </Suspense>
  );
}
