"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardGuard from "@/components/DashboardGuard";
import ProductCard from "@/components/ProductCard";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import { getCategoryInfo } from "@/lib/categories";
import { formatTranslatedDistance, haversineKm } from "@/lib/geo";
import { supabase } from "@/lib/supabaseClient";

/**
 * Editable profile card for updating full_name and phone in `profiles`.
 */
function CustomerProfileCard({ userId, initialName, initialPhone, onUpdated }) {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState(initialName || "");
  const [phone, setPhone] = useState(initialPhone || "");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!fullName.trim()) {
      setErrorMessage(t("auth.errInvalidName"));
      return;
    }

    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      setErrorMessage(t("auth.errInvalidPhone"));
      return;
    }

    if (!supabase || !userId) {
      setErrorMessage(t("common.unableToConnect"));
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
        })
        .eq("id", userId);

      if (error) {
        setErrorMessage(error.message || t("dashboard.errUpdateProfile"));
        setSaving(false);
        return;
      }

      await onUpdated(userId);
      setSuccessMessage(t("dashboard.profileUpdated"));
    } catch {
      setErrorMessage(t("common.somethingWrong"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-plum-100 pb-4">
        <h2 className="text-xl font-bold text-plum-900">
          {t("dashboard.yourProfileHeading")}
        </h2>
        <p className="mt-1 text-sm text-plum-700">
          {t("dashboard.yourProfileSub")}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="customer-full-name"
              className="block text-sm font-medium text-plum-900"
            >
              {t("auth.fullNameLabel")}
            </label>
            <input
              id="customer-full-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("auth.fullNamePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          <div>
            <label
              htmlFor="customer-phone"
              className="block text-sm font-medium text-plum-900"
            >
              {t("auth.phoneLabel")}
            </label>
            <input
              id="customer-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("auth.phonePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-plum-800 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-plum-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? t("common.saving") : t("dashboard.saveProfile")}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Customer Dashboard (/dashboard/customer)
 * Protected for signed-in users with role === "customer".
 */
function CustomerDashboardContent() {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const { location, radiusKm, openGate } = useLocation();

  const [savedStores, setSavedStores] = useState([]);
  const [allStores, setAllStores] = useState([]);
  const [freshProducts, setFreshProducts] = useState([]);
  const [totalProductsCount, setTotalProductsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [removingStoreId, setRemovingStoreId] = useState(null);
  const [removeError, setRemoveError] = useState("");

  const loadDashboardData = useCallback(async () => {
    if (!supabase || !user?.id) return;

    try {
      const [favoritesRes, storesRes, productsRes, productsCountRes] =
        await Promise.all([
          supabase
            .from("favorites")
            .select(
              "store_id, stores(id, name, slug, category, address, latitude, longitude)"
            )
            .eq("user_id", user.id),
          supabase
            .from("stores")
            .select("id, name, slug, category, address, latitude, longitude")
            .order("id", { ascending: false }),
          supabase
            .from("products")
            .select(
              "id, store_id, name, price, category, image_url, stores(name)"
            )
            .order("id", { ascending: false })
            .limit(4),
          supabase.from("products").select("id", { count: "exact", head: true }),
        ]);

      if (favoritesRes.error || storesRes.error || productsRes.error) {
        setErrorMessage(
          favoritesRes.error?.message ||
            storesRes.error?.message ||
            productsRes.error?.message ||
            t("dashboard.errLoadDashboard")
        );
        setLoading(false);
        return;
      }

      const favoriteList = (favoritesRes.data || [])
        .map((row) => row.stores)
        .filter(Boolean);

      setSavedStores(favoriteList);
      setAllStores(storesRes.data || []);
      setFreshProducts(productsRes.data || []);
      setTotalProductsCount(
        productsCountRes.count ?? (productsRes.data || []).length
      );
      setErrorMessage("");
    } catch {
      setErrorMessage(t("common.somethingWrong"));
    } finally {
      setLoading(false);
    }
  }, [user?.id, t]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadDashboardData();
  }

  async function handleRemoveFavorite(storeId) {
    if (!supabase || !user?.id || !storeId) return;

    setRemovingStoreId(storeId);
    setRemoveError("");

    try {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("store_id", storeId);

      if (error) {
        setRemoveError(error.message || t("store.errRemoveFavorite"));
        setRemovingStoreId(null);
        return;
      }

      setSavedStores((prev) => prev.filter((item) => item.id !== storeId));
    } catch {
      setRemoveError(t("common.somethingWrong"));
    } finally {
      setRemovingStoreId(null);
    }
  }

  // Compute nearest stores within radiusKm when a location is saved
  const nearbyStores = useMemo(() => {
    if (!location) return [];

    return allStores
      .map((store) => ({
        ...store,
        _distanceKm: haversineKm(
          location.lat,
          location.lng,
          store.latitude,
          store.longitude
        ),
      }))
      .filter(
        (store) => store._distanceKm !== null && store._distanceKm <= radiusKm
      )
      .sort((a, b) => a._distanceKm - b._distanceKm);
  }, [allStores, location, radiusKm]);

  const nearestSixStores = nearbyStores.slice(0, 6);
  const displayName =
    profile?.full_name?.trim() || t("dashboard.customerDefaultName");
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* 1. Gradient Plum-to-Coral Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-plum-900 via-plum-700 to-coral-500 p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {/* Avatar circle with first letter of name */}
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-white/15 text-2xl font-bold text-white shadow-xs sm:h-16 sm:w-16"
            >
              {avatarLetter}
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-coral-100">
                {t("dashboard.customerBadge")}
              </span>
              <h1 className="mt-1.5 break-words text-2xl font-bold tracking-tight sm:text-3xl">
                {t("dashboard.customerWelcome", { name: displayName })}
              </h1>
              <p className="mt-0.5 truncate text-xs text-plum-100 sm:text-sm">
                {user?.email}
              </p>
            </div>
          </div>

          <Link
            href="/products?near=1"
            className="inline-flex flex-wrap items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-2.5 text-center text-sm font-bold text-plum-900 shadow-sm transition-colors hover:bg-coral-50 sm:self-center"
          >
            <span aria-hidden="true">📍</span>
            <span>{t("hero.findNearMe")}</span>
          </Link>
        </div>
      </div>

      {/* 2. Three Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Stat 1: Saved Stores */}
        <div className="flex items-center gap-4 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              {t("dashboard.savedStoresStat")}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-plum-900">
              {loading ? "..." : savedStores.length}
            </p>
            <p className="text-xs text-plum-700">
              {t("dashboard.yourFavouriteMakers")}
            </p>
          </div>
        </div>

        {/* Stat 2: Products Available */}
        <div className="flex items-center gap-4 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-800">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              {t("dashboard.productsAvailableStat")}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-plum-900">
              {loading ? "..." : totalProductsCount}
            </p>
            <p className="text-xs text-plum-700">
              {t("dashboard.acrossHerMarket")}
            </p>
          </div>
        </div>

        {/* Stat 3: Stores Near You */}
        <div className="flex items-center gap-4 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              {t("dashboard.storesNearYouStat")}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-plum-900">
              {loading ? "..." : location ? nearbyStores.length : "—"}
            </p>
            <p className="truncate text-xs text-plum-700">
              {location
                ? t("dashboard.nearAreaSub", { label: location.label })
                : t("dashboard.noLocationSetYet")}
            </p>
          </div>
        </div>
      </div>

      {/* Error banner if dashboard queries failed */}
      {errorMessage && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 rounded-xl bg-plum-800 px-5 py-2 text-xs font-semibold text-white hover:bg-plum-700"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      )}

      {/* 3. Saved Stores Grid */}
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum-100 pb-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-plum-900">
              {t("dashboard.savedStoresHeading")}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {t("dashboard.savedStoresSub")}
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-coral-600 hover:underline"
          >
            {t("dashboard.exploreMarketplace")} &rarr;
          </Link>
        </div>

        {removeError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {removeError}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-plum-50"
              />
            ))}
          </div>
        ) : savedStores.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-plum-50/40 p-8 text-center">
            <p className="text-2xl" aria-hidden="true">
              💝
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {t("dashboard.noSavedStoresYet")}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {t("dashboard.noSavedStoresSub")}
            </p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-coral-600"
            >
              {t("dashboard.browseMarketplace")}
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedStores.map((store) => {
              const cat = getCategoryInfo(store.category);
              const distKm = location
                ? haversineKm(
                    location.lat,
                    location.lng,
                    store.latitude,
                    store.longitude
                  )
                : null;
              const isRemoving = removingStoreId === store.id;

              return (
                <article
                  key={store.id}
                  className="flex flex-col justify-between rounded-2xl border border-plum-100 bg-plum-50/30 p-5 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-plum-800 shadow-2xs">
                        <span aria-hidden="true">{cat.emoji}</span>
                        <span>{t(`categories.${cat.value}`)}</span>
                      </span>

                      {distKm !== null && (
                        <span className="rounded-full bg-coral-50 px-2.5 py-0.5 text-xs font-semibold text-coral-600">
                          📍 {formatTranslatedDistance(distKm, t)}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 break-words text-base font-bold text-plum-900">
                      {store.name}
                    </h3>
                    <p className="mt-1 break-words text-xs text-plum-700">
                      📍 {store.address || t("store.localNeighbourhood")}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-plum-100 pt-3">
                    <Link
                      href={`/store/${store.slug}`}
                      className="text-xs font-semibold text-plum-800 hover:text-coral-600 hover:underline"
                    >
                      {t("dashboard.visitStore")} &rarr;
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(store.id)}
                      disabled={isRemoving}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      {isRemoving
                        ? t("dashboard.removing")
                        : t("dashboard.remove")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Stores Near You Section (Nearest 6) */}
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-plum-100 pb-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-plum-900">
              {t("dashboard.storesNearYouHeading")}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {location
                ? t("dashboard.storesNearYouSub", {
                    radius: radiusKm,
                    label: location.label,
                  })
                : t("dashboard.setAreaSub")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openGate(location ? "change" : "initial")}
            className="rounded-xl border border-plum-200 bg-plum-50 px-4 py-2 text-xs font-semibold text-plum-800 transition-colors hover:bg-plum-100"
          >
            {location
              ? t("location.changeLocationBtn")
              : t("dashboard.setLocation")}
          </button>
        </div>

        {!location ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-plum-50/40 p-8 text-center">
            <p className="text-2xl" aria-hidden="true">
              📍
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {t("dashboard.noLocationSavedYet")}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {t("dashboard.noLocationSavedSub")}
            </p>
            <button
              type="button"
              onClick={() => openGate("initial")}
              className="mt-4 rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-coral-600"
            >
              {t("dashboard.setLocation")}
            </button>
          </div>
        ) : loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-plum-50"
              />
            ))}
          </div>
        ) : nearestSixStores.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-plum-50/40 p-8 text-center">
            <p className="text-2xl" aria-hidden="true">
              🏪
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {t("dashboard.noStoresWithinRadius", {
                radius: radiusKm,
                label: location.label,
              })}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {t("dashboard.tryAnotherOrBrowse")}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => openGate("change")}
                className="rounded-xl bg-plum-800 px-4 py-2 text-xs font-semibold text-white hover:bg-plum-700"
              >
                {t("location.changeLocationBtn")}
              </button>
              <Link
                href="/products?all=1"
                className="rounded-xl border border-plum-200 px-4 py-2 text-xs font-semibold text-plum-800 hover:bg-plum-50"
              >
                {t("location.browseAllProducts")}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nearestSixStores.map((store) => {
              const cat = getCategoryInfo(store.category);
              return (
                <Link
                  key={store.id}
                  href={`/store/${store.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-plum-100 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-coral-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-plum-50 px-2.5 py-1 text-xs font-medium text-plum-800">
                        <span aria-hidden="true">{cat.emoji}</span>
                        <span>{t(`categories.${cat.value}`)}</span>
                      </span>
                      <span className="rounded-full bg-coral-50 px-2.5 py-1 text-xs font-semibold text-coral-600">
                        📍 {formatTranslatedDistance(store._distanceKm, t)}
                      </span>
                    </div>

                    <h3 className="mt-3 break-words text-base font-bold text-plum-900 group-hover:text-plum-700">
                      {store.name}
                    </h3>
                    <p className="mt-1 break-words text-xs text-plum-700">
                      📍 {store.address || t("store.localNeighbourhood")}
                    </p>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-coral-600">
                    {t("home.visitStorefront")} &rarr;
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Fresh Picks (Latest 4 Products) */}
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum-100 pb-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-plum-900">
              {t("dashboard.freshPicksHeading")}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {t("dashboard.freshPicksSub")}
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-coral-600 hover:underline"
          >
            {t("home.viewAllProducts")} &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-64 animate-pulse rounded-2xl bg-plum-50"
              />
            ))}
          </div>
        ) : freshProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-plum-200 bg-plum-50/40 p-8 text-center">
            <p className="text-sm font-medium text-plum-800">
              {t("home.noProductsListedYet")}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {freshProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image_url}
                name={product.name}
                price={product.price}
                category={product.category}
                storeName={product.stores?.name}
              />
            ))}
          </div>
        )}
      </div>

      {/* 6. Your Profile Card */}
      <CustomerProfileCard
        key={`${profile?.id || "p"}-${profile?.full_name || ""}-${profile?.phone || ""}`}
        userId={user?.id}
        initialName={profile?.full_name || ""}
        initialPhone={profile?.phone || ""}
        onUpdated={refreshProfile}
      />
    </section>
  );
}

export default function CustomerDashboardPage() {
  return (
    <DashboardGuard requiredRole="customer">
      <CustomerDashboardContent />
    </DashboardGuard>
  );
}
