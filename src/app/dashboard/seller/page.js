"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import DashboardGuard from "@/components/DashboardGuard";
import StorefrontCard from "@/components/seller/StorefrontCard";
import ProductManager from "@/components/seller/ProductManager";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { supabase } from "@/lib/supabaseClient";
import { getCategoryInfo } from "@/lib/categories";

/**
 * Seller Dashboard (/dashboard/seller)
 * Protected for sellers only. Displays welcome header, stat cards,
 * storefront create/edit card, and product management grid.
 */
function SellerDashboardContent() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const [store, setStore] = useState(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [storeError, setStoreError] = useState("");

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");

  // Load the seller's products once we know their store ID
  const fetchProducts = useCallback(async (storeId) => {
    if (!supabase || !storeId) return;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("store_id", storeId)
      .order("id", { ascending: false });

    if (error) {
      setProductsError(error.message || t("products.couldNotLoadProducts"));
      setLoadingProducts(false);
      return;
    }

    setProducts(data || []);
    setProductsError("");
    setLoadingProducts(false);
  }, [t]);

  // Load the seller's store (one store per seller via owner_id)
  const fetchStoreAndProducts = useCallback(async () => {
    if (!supabase || !user?.id) return;

    const { data: storeData, error: storeFetchError } = await supabase
      .from("stores")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (storeFetchError) {
      setStoreError(
        storeFetchError.message || t("dashboard.couldNotLoadStorefront")
      );
      setLoadingStore(false);
      return;
    }

    setStore(storeData || null);
    setStoreError("");
    setLoadingStore(false);

    if (storeData?.id) {
      setLoadingProducts(true);
      await fetchProducts(storeData.id);
    } else {
      setProducts([]);
      setLoadingProducts(false);
    }
  }, [user?.id, fetchProducts, t]);

  useEffect(() => {
    fetchStoreAndProducts();
  }, [fetchStoreAndProducts]);

  function handleRetryStore() {
    setLoadingStore(true);
    setStoreError("");
    fetchStoreAndProducts();
  }

  function handleRetryProducts() {
    if (!store?.id) return;
    setLoadingProducts(true);
    setProductsError("");
    fetchProducts(store.id);
  }

  function handleStoreSaved(savedStore) {
    const isFirstStore = !store;
    setStore(savedStore);
    if (isFirstStore && savedStore?.id) {
      setLoadingProducts(true);
      fetchProducts(savedStore.id);
    }
  }

  const storeCategory = store ? getCategoryInfo(store.category) : null;

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      {/* 1. Welcome Header */}
      <div className="rounded-2xl bg-plum-800 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-block rounded-full bg-coral-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-coral-200">
              {t("dashboard.sellerBadge")}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {t("dashboard.sellerWelcome", {
                name: profile?.full_name || t("dashboard.sellerDefaultName"),
              })}
            </h1>
            <p className="mt-1 text-sm text-plum-200">
              {t("dashboard.sellerSubtitle")}
            </p>
          </div>

          {store && (
            <Link
              href={`/store/${store.slug}`}
              className="inline-flex flex-wrap items-center justify-center gap-2 self-start rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600 sm:self-center"
            >
              <span>{t("dashboard.viewStorefront")}</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Stat Card: Number of Products */}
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
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              {t("dashboard.productsListed")}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-plum-900">
              {loadingStore || loadingProducts ? "..." : products.length}
            </p>
            <p className="text-xs text-plum-700">
              {store
                ? t("dashboard.activeItemsShop")
                : t("dashboard.createStoreToAdd")}
            </p>
          </div>
        </div>

        {/* Stat Card: Store Status */}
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
                d="M3 9l1-5h16l1 5M4 9v11a1 1 0 001 1h14a1 1 0 001-1V9M9 21V13h6v8"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-plum-600">
              {t("dashboard.storeStatus")}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-plum-900">
              {loadingStore
                ? "..."
                : store
                  ? t("dashboard.statusLive")
                  : t("dashboard.statusNotSetUp")}
            </p>
            <p className="break-words text-xs text-plum-700">
              {loadingStore
                ? t("dashboard.checkingStorefront")
                : store
                  ? `${store.name} (${storeCategory.emoji} ${t(
                      `categories.${storeCategory.value}`
                    )})`
                  : t("dashboard.fillStoreDetails")}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Storefront Card (loading / error / create or edit) */}
      {loadingStore ? (
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-plum-700">
            {t("dashboard.loadingStorefront")}
          </p>
        </div>
      ) : storeError ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-plum-900">
            {t("dashboard.couldNotLoadStorefront")}
          </h2>
          <p className="mt-1 text-sm text-red-700">{storeError}</p>
          <button
            type="button"
            onClick={handleRetryStore}
            className="mt-4 rounded-xl bg-plum-800 px-4 py-2 text-sm font-medium text-white hover:bg-plum-700"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : (
        <StorefrontCard
          key={store ? store.id : "new-store"}
          userId={user?.id}
          defaultPhone={profile?.phone || ""}
          store={store}
          onStoreSaved={handleStoreSaved}
        />
      )}

      {/* 4. Your Products Section */}
      {!loadingStore && !storeError && (
        <ProductManager
          userId={user?.id}
          store={store}
          products={products}
          loadingProducts={loadingProducts}
          productsError={productsError}
          onRetryLoad={handleRetryProducts}
          onProductsChange={setProducts}
        />
      )}
    </section>
  );
}

export default function SellerDashboardPage() {
  return (
    <DashboardGuard requiredRole="seller">
      <SellerDashboardContent />
    </DashboardGuard>
  );
}
