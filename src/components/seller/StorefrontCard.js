"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { CATEGORIES, slugify } from "@/lib/categories";
import { getCurrentPosition } from "@/lib/geo";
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
      return "Please enter your store name.";
    }
    if (!isEditing && !slugify(name)) {
      return "Store name must include at least one letter or number for its web link.";
    }
    if (!category) {
      return "Please choose a store category.";
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return "Please enter a valid phone or WhatsApp number.";
    }
    if (!address.trim()) {
      return "Please enter your store area or address.";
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
      setLocationError(
        err?.message || "Could not detect your current location."
      );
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
      setErrorMessage(
        "Unable to connect right now. Please refresh and try again."
      );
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
          setErrorMessage(
            error.message || "Could not update your storefront."
          );
          setSaving(false);
          return;
        }

        onStoreSaved(data);
        setSuccessMessage("Storefront details updated!");
      } else {
        // Auto-generate slug from store name and check if it's already taken
        const newSlug = slugify(name);

        const { data: existingSlug, error: slugCheckError } = await supabase
          .from("stores")
          .select("id")
          .eq("slug", newSlug)
          .maybeSingle();

        if (slugCheckError) {
          setErrorMessage(
            "Could not verify store link availability. Please try again."
          );
          setSaving(false);
          return;
        }

        if (existingSlug) {
          setErrorMessage(
            `A store using the link "/store/${newSlug}" already exists. Please choose a slightly different store name.`
          );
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
                ? `A store using the link "/store/${newSlug}" already exists. Please try another name.`
                : "You already have a storefront registered on this account."
            );
          } else {
            setErrorMessage(
              error.message || "Could not create your storefront."
            );
          }
          setSaving(false);
          return;
        }

        onStoreSaved(data);
        setSuccessMessage("Your storefront is live!");
      }
    } catch {
      setErrorMessage("Something went wrong while saving your storefront.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
      {/* Card Header */}
      <div className="flex flex-col gap-3 border-b border-plum-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-plum-900">Your storefront</h2>
          <p className="mt-1 text-sm text-plum-700">
            {isEditing
              ? "Update your business details and store pin anytime."
              : "Set up your shop profile so customers can discover your work."}
          </p>
        </div>

        {isEditing && (
          <Link
            href={`/store/${store.slug}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-plum-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-plum-700"
          >
            <span>View storefront</span>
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
              Store Name
            </label>
            <input
              id="store-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Meena's Cakes"
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
            <p className="mt-1.5 text-xs text-plum-600">
              Store link:{" "}
              <span className="font-mono font-medium text-plum-800">
                /store/{previewSlug || "your-store-name"}
              </span>
            </p>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="store-category"
              className="block text-sm font-medium text-plum-900"
            >
              Category
            </label>
            <select
              id="store-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-plum-200 bg-white px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.emoji} {cat.label}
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
              Phone / WhatsApp Number
            </label>
            <input
              id="store-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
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
              Address / Neighbourhood
            </label>
            <input
              id="store-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Indiranagar, Bengaluru"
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
            About Your Store
          </label>
          <textarea
            id="store-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell customers what you make, custom orders you accept, or your story..."
            className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
          />
        </div>

        {/* Store Location Section */}
        <div className="space-y-3 rounded-2xl border border-plum-100 bg-plum-50/40 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-plum-900">
                Store location
              </h3>
              <p className="text-xs text-plum-700">
                Optional, but helps nearby buyers find your products in &ldquo;Near
                me&rdquo;.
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
                {locating ? "Finding location..." : "Use my current location"}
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
              Pick on map (click anywhere or drag the pin):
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
                  Saved pin: {latitude}, {longitude}
                </span>
                <button
                  type="button"
                  onClick={handleClearLocation}
                  className="font-semibold text-red-600 hover:underline"
                >
                  Clear
                </button>
              </>
            ) : (
              <span className="text-plum-600">
                No map pin set yet — your typed address will still be shown.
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
                ? "Saving Changes..."
                : "Creating Storefront..."
              : isEditing
                ? "Save Storefront"
                : "Create Storefront"}
          </button>
        </div>
      </form>
    </div>
  );
}
