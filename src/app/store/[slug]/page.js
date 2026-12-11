"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getCategoryInfo } from "@/lib/categories";
import { useAuth } from "@/context/AuthContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { useLanguage } from "@/context/LanguageContext";
import ProductCard from "@/components/ProductCard";
import LeafletMap from "@/components/LeafletMap";
import ContactSellerButtons from "@/components/ContactSellerButtons";

/**
 * Inner client component for /store/[slug].
 * Uses useParams() (wrapped in Suspense below for Cache Components compatibility).
 */
function StorefrontContent() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;
  const { user, profile, loading: authLoading } = useAuth();
  const { t } = useLanguage();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [errorMessage, setErrorMessage] = useState("");

  // Favorite ("Save store") state
  const [isSaved, setIsSaved] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");

  const loadStorefront = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !slug) {
      return;
    }

    try {
      const { data: storeData, error: storeError } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (storeError) {
        setErrorMessage(
          storeError.message || t("store.unableToLoadStore")
        );
        setLoading(false);
        return;
      }

      if (!storeData) {
        setStore(null);
        setProducts([]);
        setErrorMessage("");
        setLoading(false);
        return;
      }

      setStore(storeData);

      // Load all products belonging to this store
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, store_id, name, price, category, image_url")
        .eq("store_id", storeData.id)
        .order("id", { ascending: false });

      if (productsError) {
        setErrorMessage(
          productsError.message || t("products.couldNotLoadProducts")
        );
        setLoading(false);
        return;
      }

      setProducts(productsData || []);
      setErrorMessage("");
    } catch {
      setErrorMessage(t("common.somethingWrong"));
    } finally {
      setLoading(false);
    }
  }, [slug, t]);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  // Check if this store is already in the signed-in customer's favorites
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !store?.id || !user?.id) {
      return;
    }
    if (profile?.role && profile.role !== "customer") {
      return;
    }

    let cancelled = false;

    async function checkFavorite() {
      const { data, error } = await supabase
        .from("favorites")
        .select("store_id")
        .eq("user_id", user.id)
        .eq("store_id", store.id)
        .maybeSingle();

      if (cancelled || error) return;
      setIsSaved(Boolean(data));
    }

    checkFavorite();
    return () => {
      cancelled = true;
    };
  }, [store?.id, user?.id, profile?.role]);

  async function handleToggleFavorite() {
    setFavoriteError("");

    // Logged-out visitors are sent to /login
    if (!user) {
      router.push("/login");
      return;
    }

    if (!supabase || !store?.id || profile?.role !== "customer") {
      return;
    }

    setSavingFavorite(true);

    try {
      if (isSaved) {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("store_id", store.id);

        if (error) {
          setFavoriteError(error.message || t("store.errRemoveFavorite"));
          setSavingFavorite(false);
          return;
        }
        setIsSaved(false);
      } else {
        const { error } = await supabase.from("favorites").insert({
          user_id: user.id,
          store_id: store.id,
        });

        if (error) {
          setFavoriteError(error.message || t("store.errSaveFavorite"));
          setSavingFavorite(false);
          return;
        }
        setIsSaved(true);
      }
    } catch {
      setFavoriteError(t("common.somethingWrong"));
    } finally {
      setSavingFavorite(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    setErrorMessage("");
    loadStorefront();
  }

  // Loading skeleton
  if (loading) {
    return (
      <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <div className="h-44 w-full animate-pulse rounded-3xl bg-plum-100/70" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl bg-white shadow-sm"
            />
          ))}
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
            {t("store.unableToLoadStore")}
          </h1>
          <p className="mt-2 text-sm text-red-700">{errorMessage}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-plum-700"
            >
              {t("common.tryAgain")}
            </button>
            <Link
              href="/products"
              className="rounded-xl border border-plum-200 bg-white px-5 py-2.5 text-sm font-medium text-plum-800 hover:bg-plum-50"
            >
              {t("products.browseAllProducts")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Friendly "Store not found" state
  if (!store) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center shadow-sm">
          <p className="text-3xl" aria-hidden="true">
            🏪
          </p>
          <h1 className="mt-3 text-2xl font-bold text-plum-900">
            {t("store.storeNotFound")}
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            {t("store.storeNotFoundSub", { slug })}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-600"
            >
              {t("products.browseAllProducts")}
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-plum-200 px-5 py-2.5 text-sm font-medium text-plum-800 hover:bg-plum-50"
            >
              {t("common.backToHome")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const cat = getCategoryInfo(store.category);
  const hasCoordinates =
    store.latitude !== null &&
    store.latitude !== undefined &&
    store.longitude !== null &&
    store.longitude !== undefined &&
    !Number.isNaN(Number(store.latitude)) &&
    !Number.isNaN(Number(store.longitude));

  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${store.latitude},${store.longitude}`
    : "";

  const showSaveButton = !authLoading && (!user || profile?.role === "customer");

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      {/* Storefront Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-plum-900 via-plum-800 to-plum-700 p-6 text-white shadow-md sm:p-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-500/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-coral-200">
              <span aria-hidden="true">{cat.emoji}</span>
              <span>{t(`categories.${cat.value}`)}</span>
            </span>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {store.name}
            </h1>
          </div>

          {/* Heart Save Store button for customers & logged-out visitors */}
          {showSaveButton && (
            <button
              type="button"
              onClick={handleToggleFavorite}
              disabled={savingFavorite}
              aria-pressed={isSaved}
              className={`inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 ${
                isSaved
                  ? "bg-coral-500 text-white hover:bg-coral-600"
                  : "border border-white/25 bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill={isSaved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
              <span>
                {savingFavorite
                  ? t("store.saving")
                  : isSaved
                    ? t("store.saved")
                    : t("store.saveStore")}
              </span>
            </button>
          )}
        </div>

        {favoriteError && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-red-500/20 px-3.5 py-2 text-xs text-red-100"
          >
            {favoriteError}
          </p>
        )}

        {store.description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-plum-100 sm:text-base">
            {store.description}
          </p>
        )}

        {store.address && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-medium text-coral-100 sm:text-sm">
            <span aria-hidden="true">📍</span>
            <span>{store.address}</span>
          </p>
        )}
      </div>

      {/* Contact Seller + Store Location Grid */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          hasCoordinates ? "lg:grid-cols-2" : ""
        }`}
      >
        {/* Contact Seller Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-plum-100 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-plum-900">
              {t("store.contactSeller")}
            </h2>
            <p className="mt-1 text-sm text-plum-700">
              {t("store.contactSellerSub", { name: store.name })}
            </p>
            {store.address && (
              <p className="mt-3 text-sm text-plum-800">
                <span className="font-semibold">{t("store.addressLabel")}</span>{" "}
                {store.address}
              </p>
            )}
          </div>

          <div className="mt-5">
            <ContactSellerButtons
              phone={store.phone}
              whatsappMessage={t("store.storeWhatsappMsg", {
                storeName: store.name,
              })}
            />
          </div>
        </div>

        {/* Store Map Card (hidden when no coordinates exist) */}
        {hasCoordinates && (
          <div className="space-y-3 rounded-2xl border border-plum-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-plum-900">
                {t("store.storeLocation")}
              </h2>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-coral-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-coral-600"
              >
                <span aria-hidden="true">🧭</span>
                <span>{t("store.getDirections")}</span>
              </a>
            </div>

            <LeafletMap
              latitude={Number(store.latitude)}
              longitude={Number(store.longitude)}
              popupText={store.name}
              heightClass="h-56"
            />
          </div>
        )}
      </div>

      {/* Store Products Grid */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-plum-900">
            {t("store.productsFrom", { name: store.name })}
          </h2>
          <span className="text-sm text-plum-700">
            {products.length === 1
              ? t("store.itemCountSingle")
              : t("store.itemCountPlural", { count: products.length })}
          </span>
        </div>

        {products.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-plum-200 bg-white p-10 text-center">
            <p className="text-2xl" aria-hidden="true">
              🛍️
            </p>
            <h3 className="mt-2 text-base font-semibold text-plum-900">
              {t("store.noProductsYet")}
            </h3>
            <p className="mt-1 text-sm text-plum-700">
              {t("store.noProductsYetSub")}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.image_url}
                name={product.name}
                price={product.price}
                category={product.category}
                storeName={store.name}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function StorefrontFallback() {
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="h-44 w-full animate-pulse rounded-3xl bg-plum-100/70" />
    </section>
  );
}

export default function StorePage() {
  return (
    <Suspense fallback={<StorefrontFallback />}>
      <StorefrontContent />
    </Suspense>
  );
}
