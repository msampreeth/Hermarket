"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { CATEGORIES, slugify } from "@/lib/categories";
import { getCurrentPosition, getGeoErrorMessage } from "@/lib/geo";
import { useLanguage } from "@/context/LanguageContext";
import LeafletMap from "@/components/LeafletMap";

/**
 * "Your storefront" card on the seller dashboard.
 * - If the seller has no store yet: shows a form to create one with auto-generated slug.
 * - If the seller already has a store: lets her edit details, pick her store location, and open /store/<slug>.
 */
export default function StorefrontCard({
  userId,
  defaultPhone,
  store,
  onStoreSaved,
}) {
  const { t } = useLanguage();
  const isEditing = Boolean(store);

  // Form fields initialized from existing store or safe defaults
  const [name, setName] = useState(store?.name || "");
  const [description, setDescription] = useState(store?.description || "");
  const [category, setCategory] = useState(store?.category || "bakery");
  const [phone, setPhone] = useState(store?.phone || defaultPhone || "");
  const [address, setAddress] = useState(store?.address || "");
  const [latitude, setLatitude] = useState(
    store?.latitude !== null && store?.latitude !== undefined
      ? Number(store.latitude)
      : null
  );
  const [longitude, setLongitude] = useState(
    store?.longitude !== null && store?.longitude !== undefined
      ? Number(store.longitude)
      : null
  );

  // UI feedback states
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Live preview of the URL slug when creating a new store
  const previewSlug = isEditing ? store.slug : slugify(name);
  const hasCoordinates = latitude !== null && longitude !== null;

  function validateForm() {
    if (!name.trim()) {
      return t("dashboard.errStoreName");
    }
    if (!isEditing && !slugify(name)) {
      return t("dashboard.errStoreSlugChars");
    }
    if (!category) {
      return t("dashboard.errStoreCategory");
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return t("dashboard.errStorePhone");
    }
    if (!address.trim()) {
      return t("dashboard.errStoreAddress");
    }
    return "";
  }

  async function handleUseCurrentLocation() {
    setLocationError("");
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      setLatitude(Number(pos.lat.toFixed(6)));
      setLongitude(Number(pos.lng.toFixed(6)));
    } catch (err) {
      setLocationError(getGeoErrorMessage(err, t));
    } finally {
      setLocating(false);
    }
  }

  function handleClearLocation() {
    setLatitude(null);
    setLongitude(null);
    setLocationError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (!supabase || !userId) {
      setErrorMessage(t("common.unableToConnect"));
      return;
    }

    setSaving(true);

    try {
      if (isEditing) {
        // Update existing storefront (keep slug stable so shared links don't break)
        const { data, error } = await supabase
          .from("stores")
          .update({
            name: name.trim(),
            description: description.trim(),
            category,
            phone: phone.trim(),
            address: address.trim(),
            latitude,
            longitude,
          })
          .eq("id", store.id)
          .eq("owner_id", userId)
          .select("*")
          .single();

        if (error) {
          setErrorMessage(error.message || t("dashboard.errUpdateStore"));
          setSaving(false);
          return;
        }

        onStoreSaved(data);
        setSuccessMessage(t("dashboard.storeUpdated"));
      } else {
        // Auto-generate slug from store name and check if it's already taken
        const newSlug = slugify(name);

        const { data: existingSlug, error: slugCheckError } = await supabase
          .from("stores")
          .select("id")
          .eq("slug", newSlug)
          .maybeSingle();

        if (slugCheckError) {
          setErrorMessage(t("dashboard.errVerifySlug"));
          setSaving(false);
          return;
        }

        if (existingSlug) {
          setErrorMessage(t("dashboard.errSlugTaken", { slug: newSlug }));
          setSaving(false);
          return;
        }

        // Insert the new store row for this seller
        const { data, error } = await supabase
          .from("stores")
          .insert({
            owner_id: userId,
            name: name.trim(),
            slug: newSlug,
            description: description.trim(),
            category,
            phone: phone.trim(),
            address: address.trim(),
            latitude,
            longitude,
          })
          .select("*")
          .single();

        if (error) {
          // Handle race-condition unique constraint violations cleanly
          if (error.code === "23505") {
            setErrorMessage(
              error.message?.includes("slug")
                ? t("dashboard.errSlugTaken", { slug: newSlug })
                : t("dashboard.errAlreadyHasStore")
            );
          } else {
            setErrorMessage(error.message || t("dashboard.errCreateStore"));
          }
          setSaving(false);
          return;
        }

        onStoreSaved(data);
        setSuccessMessage(t("dashboard.storeLive"));
      }
    } catch {
      setErrorMessage(t("common.somethingWrong"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
      {/* Card Header */}
      <div className="flex flex-col gap-3 border-b border-plum-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-plum-900">
            {t("dashboard.yourStorefront")}
          </h2>
          <p className="mt-1 text-sm text-plum-700">
            {isEditing
              ? t("dashboard.storefrontEditSub")
              : t("dashboard.storefrontCreateSub")}
          </p>
        </div>

        {isEditing && (
          <Link
            href={`/store/${store.slug}`}
            className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-plum-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-plum-700"
          >
            <span>{t("dashboard.viewStorefront")}</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        )}
      </div>

      {/* Feedback banners */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {/* Storefront Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Store name */}
          <div>
            <label
              htmlFor="store-name"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.storeNameLabel")}
            </label>
            <input
              id="store-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("dashboard.storeNamePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
            <p className="mt-1.5 break-all text-xs text-plum-600">
              {t("dashboard.storeLinkLabel")}{" "}
              <span className="font-mono font-medium text-plum-800">
                /store/{previewSlug || t("dashboard.yourStoreNameSlug")}
              </span>
            </p>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="store-category"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.categoryLabel")}
            </label>
            <select
              id="store-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-plum-200 bg-white px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.emoji} {t(`categories.${cat.value}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Phone / WhatsApp */}
          <div>
            <label
              htmlFor="store-phone"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.phoneWhatsAppLabel")}
            </label>
            <input
              id="store-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("auth.phonePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Address (manual fallback & display text) */}
          <div>
            <label
              htmlFor="store-address"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.addressLabel")}
            </label>
            <input
              id="store-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t("dashboard.addressPlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="store-description"
            className="block text-sm font-medium text-plum-900"
          >
            {t("dashboard.aboutStoreLabel")}
          </label>
          <textarea
            id="store-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("dashboard.aboutStorePlaceholder")}
            className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
          />
        </div>

        {/* Store Location Section */}
        <div className="space-y-3 rounded-2xl border border-plum-100 bg-plum-50/40 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-plum-900">
                {t("dashboard.storeLocationHeading")}
              </h3>
              <p className="text-xs text-plum-700">
                {t("dashboard.storeLocationSub")}
              </p>
            </div>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-4 py-2 text-xs font-semibold text-plum-800 shadow-xs transition-colors hover:bg-plum-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden="true">📍</span>
              <span>
                {locating
                  ? t("dashboard.findingLocation")
                  : t("dashboard.useCurrentLocation")}
              </span>
            </button>
          </div>

          {locationError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {locationError}
            </div>
          )}

          {/* Interactive Leaflet Map Picker */}
          <div>
            <p className="mb-2 text-xs font-medium text-plum-800">
              {t("dashboard.pickOnMapHint")}
            </p>
            <LeafletMap
              interactive
              latitude={latitude}
              longitude={longitude}
              onSelectLocation={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
                setLocationError("");
              }}
              heightClass="h-64"
            />
          </div>

          {/* Coordinates summary + Clear button */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-plum-100 bg-white px-3.5 py-2.5 text-xs">
            {hasCoordinates ? (
              <>
                <span className="font-mono text-plum-800">
                  {t("dashboard.savedPinLabel", {
                    lat: latitude,
                    lng: longitude,
                  })}
                </span>
                <button
                  type="button"
                  onClick={handleClearLocation}
                  className="font-semibold text-red-600 hover:underline"
                >
                  {t("common.clear")}
                </button>
              </>
            ) : (
              <span className="text-plum-600">
                {t("dashboard.noMapPinNote")}
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-coral-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving
              ? isEditing
                ? t("dashboard.savingChanges")
                : t("dashboard.creatingStorefront")
              : isEditing
                ? t("dashboard.saveStorefront")
                : t("dashboard.createStorefront")}
          </button>
        </div>
      </form>
    </div>
  );
}
